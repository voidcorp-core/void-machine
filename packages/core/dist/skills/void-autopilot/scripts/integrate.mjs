// Local integration for the autopilot: each ticket lands on a local integration branch by
// fast-forward, after an independent review bound to its exact change and green checks on its
// exact commit. Nothing here pushes or merges remotely; the run ends with one pull request a
// person or the merge queue decides. Node and Git only. See adr:559cdd1c.
//
// Commands (JSON on stdout; exit 0 ok, 1 refused, 2 usage or Git error):
//   start    --integration <branch> --base <ref>
//   worker   --ticket <id> --branch <b> --integration <i> --path <dir> --protect <a,b>
//   review   --ticket <id> --branch <b> --integration <i> --path <dir>
//   record   --ticket <id> --head <sha> --integration-tip <sha> --path <dir> --writer <id> --reviewer <id> --verdict <file>
//   verify   --path <dir> -- <command...>
//   land     --ticket <id> --branch <b> --integration <i> --expect-tip <sha>
//   sync     --integration <i> --base <ref> --expect-tip <sha>
//   isolate  --ticket <id> --branch <b> --integration <i> --base <ref> --target <branch>
//   frontier --base <ref> --integration <i>
//   publish  --base <ref> --integration <i>
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, checkBranch, checkTicket, git, main, stateDir, writeOnce } from './fingerprint.mjs';

/**
 * What the loop never lands itself: what judges a change, what runs it, and what a reviewer
 * loads from the worktree it reads. A ticket touching one goes to a person in its own pull
 * request. The integration tip's `.void/protected-paths` (one pattern per line) and
 * `.void/config.json` `autopilot.protectedPaths` add to this floor; nothing removes from it.
 * Matching ignores case: a case-insensitive file system loads `claude.md` as `CLAUDE.md`.
 */
export const PROTECTED_FLOOR = ['.github/**', '.gitlab-ci.yml', '.gitattributes', '.gitmodules', '.void/**',
  '.agents/**', '.claude/**', '.codex/**', '.mcp.json', '.githooks/**', '.husky/**', '**/AGENTS.md', '**/CLAUDE.md',
  '**/skills/void-autopilot/**'];
const SHA = /^[0-9a-f]{40}$/;
// A transport no helper serves: Git refuses at once, without a network lookup.
const PUSH_REFUSED = 'autopilot-push-refused::worker-is-commit-only';
// Diffs read as Git stores them: no external driver, no text conversion, no colour.
const DIFF = ['diff', '--no-ext-diff', '--no-textconv', '--no-color'];
const CHAIN_MAX = 10_000;

const rev = (root, ref) => git(root, ['rev-parse', '--verify', '--quiet', `${checkBranch(ref)}^{commit}`]).trim();
const sha = (root, value) => git(root, ['rev-parse', '--verify', '--quiet', `${value}^{commit}`]).trim();
const isAncestor = (root, older, newer) =>
  spawnSync('git', ['merge-base', '--is-ancestor', older, newer], { cwd: root }).status === 0;
const lines = (text) => text.split('\n').filter((line) => line !== '');
const refuse = (reason, extra = {}) => ({ ok: false, reason, ...extra });
const required = (flags, ...names) => {
  for (const name of names) if (typeof flags[name] !== 'string' || flags[name] === '') throw new Error(`--${name} is required`);
};

/** `**\/` spans zero or more folders, `**` anything, `*` and `?` stay within one folder. */
export function matches(pattern, path) {
  let source = '';
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === '*' && pattern[index + 1] === '*') {
      index += 1;
      if (pattern[index + 1] === '/') { index += 1; source += '(?:.*/)?'; } else source += '.*';
    } else if (char === '*') source += '[^/]*';
    else if (char === '?') source += '[^/]';
    else source += char.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${source}$`, 'i').test(path);
}

/** Files a diff touches, read NUL-separated so no path is quoted; a rename counts by both names. */
export function touched(root, from, to) {
  const fields = git(root, [...DIFF, '--name-status', '-z', '-M', from, to]).split('\0');
  const files = new Set();
  for (let index = 0; index < fields.length && fields[index] !== '';) {
    const pair = /^[RC]/.test(fields[index]);
    files.add(fields[index + 1]);
    if (pair) files.add(fields[index + 2]);
    index += pair ? 3 : 2;
  }
  return [...files].sort();
}

/** The floor plus what the integration tip adds: never the worker's own copy. */
function protectedPaths(root, tip) {
  const show = (file) => {
    const run = spawnSync('git', ['show', `${tip}:${file}`], { cwd: root, encoding: 'utf8' });
    return run.status === 0 ? run.stdout : undefined;
  };
  const listed = lines(show('.void/protected-paths') ?? '').map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
  const config = show('.void/config.json');
  const declared = config === undefined ? undefined : JSON.parse(config)?.autopilot?.protectedPaths;
  const added = Array.isArray(declared) ? declared.filter((item) => typeof item === 'string') : [];
  return [...PROTECTED_FLOOR, ...listed, ...added];
}

const protectedHits = (root, tip, files) => {
  const patterns = protectedPaths(root, tip);
  return files.filter((file) => patterns.some((pattern) => matches(pattern, file)));
};

/** `--verbatim`: whitespace is code in Python, YAML and Makefiles, so it must change the id. */
export function patchId(root, from, to) {
  const diff = git(root, [...DIFF, '--binary', '--full-index', from, to]);
  if (diff === '') return 'empty';
  return git(root, ['patch-id', '--verbatim'], diff).split(' ')[0];
}

const WEAKENING = [
  ['skipped-or-focused', /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\b(?:xit|xdescribe|fit|fdescribe)\(/],
  ['no-verify', /--no-verify\b/],
  ['continue-on-error', /continue-on-error:\s*true/],
  ['empty-catch', /catch\s*(?:\([^)]*\))?\s*\{\s*\}/],
  ['relaxed-limit', /\b(?:timeout|threshold|retries|retry)\w*\s*[:=]/i],
];
const TEST_FILE = /(?:\.(?:test|spec)\.[a-z]+$|(?:^|\/)(?:__tests__|tests?)\/)/;

/** Hunks that weaken a proof, listed for the reviewer to judge; a listing, never a verdict. */
export function weakening(root, from, to) {
  const found = [];
  let removedFrom = '';
  let file = '';
  let line = 0;
  for (const text of git(root, [...DIFF, '-U0', from, to]).split('\n')) {
    if (text.startsWith('--- ')) { removedFrom = text.slice(4).replace(/^a\//, ''); continue; }
    // A deleted file has no new name: its tests are still the ones being removed.
    if (text.startsWith('+++ ')) { file = text === '+++ /dev/null' ? removedFrom : text.slice(4).replace(/^b\//, ''); continue; }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(text);
    if (hunk) { line = Number(hunk[1]); continue; }
    if (text.startsWith('-') && TEST_FILE.test(file) && /\b(?:it|test)\(/.test(text)) {
      found.push({ file, line, kind: 'test-removed', text: text.slice(1).trim() });
    } else if (text.startsWith('+')) {
      for (const [kind, pattern] of WEAKENING) if (pattern.test(text)) found.push({ file, line, kind, text: text.slice(1).trim() });
      line += 1;
    }
  }
  return found;
}

/** The worktree that holds a branch, if one does. */
function worktreeOf(root, branch) {
  let path;
  for (const text of lines(git(root, ['worktree', 'list', '--porcelain']))) {
    if (text.startsWith('worktree ')) path = text.slice(9);
    if (text === `branch refs/heads/${branch}`) return path;
  }
  return undefined;
}

const clean = (dir) => git(dir, ['status', '--porcelain', '--untracked-files=all']) === '';
const absolute = (dir) => (isAbsolute(dir) ? dir : resolve(dir));
const state = (root, ...parts) => join(stateDir(root), ...parts);
function readJson(path) {
  if (!existsSync(path)) return undefined;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

export function start(root, { integration, base }) {
  checkBranch(integration);
  const baseSha = rev(root, base);
  if (integration === base) return refuse('the local integration branch must differ from its base');
  // Per-worktree config lets each worker worktree refuse pushes without touching the others.
  git(root, ['config', 'extensions.worktreeConfig', 'true']);
  const existing = spawnSync('git', ['rev-parse', '--verify', '--quiet', `refs/heads/${integration}`], { cwd: root });
  if (existing.status !== 0) git(root, ['branch', '--no-track', integration, baseSha]);
  return { ok: true, integration, tip: rev(root, integration), created: existing.status !== 0 };
}

export function worker(root, { ticket, branch, integration, path, protect }) {
  checkTicket(ticket);
  checkBranch(branch);
  const dir = absolute(path);
  const held = worktreeOf(root, branch);
  if (held !== undefined && held !== dir) return refuse(`${branch} is already checked out in ${held}`);
  if (held === undefined) {
    const exists = spawnSync('git', ['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`], { cwd: root }).status === 0;
    git(root, exists ? ['worktree', 'add', dir, branch] : ['worktree', 'add', '-b', branch, dir, rev(root, integration)]);
  }
  for (const remote of lines(git(dir, ['remote']))) {
    git(dir, ['config', '--worktree', `remote.${remote}.pushurl`, PUSH_REFUSED]);
  }
  const baseline = existsSync(state(root, 'fingerprints', `${ticket}.json`))
    ? 'kept' : (before(root, ticket, (protect ?? '').split(',').filter(Boolean)), 'recorded');
  return { ok: true, ticket, branch, path: dir, head: rev(dir, 'HEAD'), baseline };
}

export function review(root, { ticket, branch, integration, path }) {
  checkTicket(ticket);
  const head = rev(root, branch);
  const tip = rev(root, integration);
  if (!isAncestor(root, tip, head)) return refuse('merge the integration tip into the branch first', { head, tip });
  const dir = absolute(path);
  if (!existsSync(dir)) git(root, ['worktree', 'add', '--detach', dir, head]);
  if (rev(dir, 'HEAD') !== head) return refuse(`${dir} is not detached at ${head}`);
  const files = touched(root, tip, head);
  return { ok: true, ticket, head, integrationTip: tip, path: dir, files, protected: protectedHits(root, tip, files),
    diff: `git diff ${tip} ${head}`, weakening: weakening(root, tip, head) };
}

/**
 * Admits the reviewer's bounded answer (dispatched with reviewSubject and reviewScope, so each
 * finding is classified). `pass` holds no blocking finding; `changes-requested` and `blocked`
 * hold at least one, each with a summary and a concrete consequence, and go back to the worker.
 * `degraded`, or `blocked` on limitations alone, is a reviewer that could not judge: no verdict.
 */
export function admitVerdict(value) {
  if (value === null || typeof value !== 'object' || !Array.isArray(value.findings)) return refuse('the verdict carries no findings list');
  if (!['pass', 'changes-requested', 'blocked'].includes(value.verdict)) return refuse('the reviewer could not judge; no verdict');
  if (value.findings.some((finding) => !['blocking', 'advisory'].includes(finding?.classification))) {
    return refuse('every finding must be classified blocking or advisory; dispatch the reviewer with reviewSubject and reviewScope');
  }
  const blocking = value.findings.filter((finding) => finding.classification === 'blocking');
  if (blocking.some((finding) => typeof finding.summary !== 'string' || typeof finding.consequence !== 'string'
    || finding.summary === '' || finding.consequence === '')) {
    return refuse('a blocking finding needs a summary and a concrete consequence');
  }
  if (value.verdict === 'pass' && blocking.length > 0) return refuse('the verdict passes but lists blocking findings');
  if (value.verdict !== 'pass' && blocking.length === 0) return refuse('the reviewer could not judge; no verdict');
  return { ok: true, clean: blocking.length === 0, blocking: blocking.length };
}

const reviewsOf = (root, ticket) => {
  const folder = state(root, 'reviews', ticket);
  return existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.json'))
    .map((name) => readJson(join(folder, name))) : [];
};

export function record(root, flags) {
  required(flags, 'head', 'integration-tip', 'path', 'writer', 'reviewer', 'verdict');
  const ticket = checkTicket(flags.ticket);
  const head = flags.head;
  const tip = flags['integration-tip'];
  if (!SHA.test(head) || !SHA.test(tip)) return refuse('--head and --integration-tip must be full commit ids');
  if (!isAncestor(root, tip, head)) return refuse('the reviewed head does not contain the integration tip');
  if (flags.writer === flags.reviewer) return refuse('the reviewer must not be the writer');
  const dir = absolute(flags.path);
  if (rev(dir, 'HEAD') !== head) return refuse(`the review worktree moved away from ${head}`);
  if (!clean(dir)) return refuse('the review worktree was written to; a reviewer reads only');
  const verdict = JSON.parse(readFileSync(flags.verdict, 'utf8'));
  // The bounded receipt names the commit it read; a verdict on another head is not this one's.
  if (verdict?.review?.reviewedCommit !== head) return refuse(`the verdict does not name ${head} as its reviewedCommit`);
  const admission = admitVerdict(verdict);
  if (!admission.ok) return admission;
  const value = { schemaVersion: 1, ticket, head, integrationTip: tip, patchId: patchId(root, tip, head),
    files: touched(root, tip, head), writer: flags.writer, reviewer: flags.reviewer, clean: admission.clean,
    verdict, recordedAt: new Date().toISOString() };
  const path = state(root, 'reviews', ticket, `${head}.json`);
  if (!writeOnce(path, value)) return refuse(`a verdict is already recorded for ${ticket} at ${head}; verdicts are immutable`);
  return { ok: true, ticket, head, clean: admission.clean, blocking: admission.blocking,
    roundsBlocked: reviewsOf(root, ticket).filter((item) => item?.clean === false).length, path };
}

export function verify(root, flags) {
  required(flags, 'path');
  const command = flags['--'];
  if (!Array.isArray(command) || command.length === 0) throw new Error('give the verification command after --');
  const dir = absolute(flags.path);
  const head = rev(dir, 'HEAD');
  if (!clean(dir)) return refuse('commit or discard changes before verifying');
  // The command's own output goes to stderr, so stdout stays one JSON line.
  const run = spawnSync(command[0], command.slice(1), { cwd: dir, stdio: ['ignore', 2, 2] });
  if (rev(dir, 'HEAD') !== head || !clean(dir)) return refuse('the verification changed the worktree; its result proves nothing');
  if (run.status !== 0) return refuse(`the verification failed with status ${run.status}`, { head });
  writeOnce(state(root, 'verifications', `${head}.json`), { schemaVersion: 1, head, command, at: new Date().toISOString() });
  return { ok: true, head };
}

/**
 * The verdict that holds this head: its own, or the ticket's latest verdict when it is clean,
 * its change is byte for byte the same, and the integration commits since touched none of its
 * files. Only the latest counts, so a later blocking verdict can never be stepped over.
 */
function reviewFor(root, ticket, head, tip) {
  const own = readJson(state(root, 'reviews', ticket, `${head}.json`));
  if (own === null) return refuse('the review record of this head is unreadable');
  if (own !== undefined) return own.clean === true ? { ok: true, mode: 'exact', record: own } : refuse('the review of this head blocks');
  const reviews = reviewsOf(root, ticket);
  if (reviews.some((item) => item === null)) return refuse(`a review record of ${ticket} is unreadable`);
  const latest = reviews.sort((a, b) => String(a.recordedAt).localeCompare(String(b.recordedAt))).at(-1);
  if (latest?.clean === true && latest.patchId === patchId(root, tip, head)
    && !touched(root, latest.integrationTip, tip).some((file) => latest.files.includes(file))) {
    return { ok: true, mode: 'reused', record: latest };
  }
  return refuse('no clean verdict holds this head; review it');
}

/**
 * Each remote of the worker's worktree must still refuse pushes: exactly one push URL, the
 * refused one, since Git pushes to every value of a multi-valued key, and no URL rewrite.
 */
function pushStillRefused(root, branch) {
  const dir = worktreeOf(root, branch);
  if (dir === undefined) return false;
  const values = (key) => lines(spawnSync('git', ['config', '--worktree', '--get-all', key], { cwd: dir, encoding: 'utf8' }).stdout);
  const rewrites = spawnSync('git', ['config', '--worktree', '--get-regexp', '^url\\.'], { cwd: dir, encoding: 'utf8' }).stdout;
  return rewrites.trim() === '' && lines(git(dir, ['remote']))
    .every((remote) => values(`remote.${remote}.pushurl`).join('\n') === PUSH_REFUSED);
}

/**
 * Records a step of the chain before the ref moves, so an interruption never leaves the tip
 * without its step. A record already there must describe the same step.
 */
function recordStep(root, step) {
  const path = state(root, 'landed', `${step.head}.json`);
  if (writeOnce(path, step)) return true;
  const existing = readJson(path);
  return existing?.from === step.from && existing?.kind === step.kind;
}

export function land(root, flags) {
  required(flags, 'branch', 'integration', 'expect-tip');
  const ticket = checkTicket(flags.ticket);
  const branch = checkBranch(flags.branch);
  const integration = checkBranch(flags.integration);
  const tip = rev(root, integration);
  if (tip !== flags['expect-tip']) return refuse('the integration branch moved since it was read', { tip });
  const head = rev(root, branch);
  if (!isAncestor(root, tip, head)) return refuse('merge the integration tip into the branch first', { head, tip });
  if (head === tip) return refuse('the branch carries nothing to land');
  const holder = worktreeOf(root, integration);
  if (holder !== undefined) return refuse(`${integration} is checked out in ${holder}; landing would leave that worktree behind`);
  // The worker's own commits name the ticket; a merge of the integration tip may or may not.
  const named = new Set(lines(git(root, ['log', '--format=%(trailers:key=Void-Ticket,valueonly)', `${tip}..${head}`])));
  if (!named.has(ticket)) return refuse(`no commit of the branch carries the trailer Void-Ticket: ${ticket}`);
  const others = [...named].filter((id) => id !== ticket);
  if (others.length > 0) return refuse('the branch carries commits of other tickets', { tickets: others });
  const hits = protectedHits(root, tip, touched(root, tip, head));
  if (hits.length > 0) return refuse('a protected path goes to a person in its own pull request', { protected: hits });
  if (readJson(state(root, 'verifications', `${head}.json`)) === undefined) return refuse('no green verification is recorded for this head');
  if (!pushStillRefused(root, branch)) return refuse('the worker worktree is gone or no longer refuses pushes');
  const shared = after(root, ticket, branch);
  if (!shared.ok) return refuse(shared.reason, { changed: shared.changed, pushed: shared.pushed });
  const held = reviewFor(root, ticket, head, tip);
  if (!held.ok) return held;
  if (!recordStep(root, { schemaVersion: 1, kind: 'land', ticket, from: tip, head, reviewedHead: held.record.head,
    mode: held.mode, at: new Date().toISOString() })) return refuse(`${head} is already recorded as another step`);
  // Compare-and-swap: Git refuses when the branch no longer points at the tip read above.
  git(root, ['update-ref', '-m', `void-autopilot: land ${ticket}`, `refs/heads/${integration}`, head, tip]);
  return { ok: true, ticket, head, mode: held.mode, reviewedHead: held.record.head };
}

/** Takes a base that moved, by a merge commit built without a worktree; a conflict refuses. */
export function sync(root, flags) {
  required(flags, 'integration', 'base', 'expect-tip');
  const integration = checkBranch(flags.integration);
  const tip = rev(root, integration);
  if (tip !== flags['expect-tip']) return refuse('the integration branch moved since it was read', { tip });
  const baseSha = rev(root, flags.base);
  if (isAncestor(root, baseSha, tip)) return { ok: true, tip, synced: false };
  const merged = spawnSync('git', ['merge-tree', '--write-tree', '--no-messages', tip, baseSha], { cwd: root, encoding: 'utf8' });
  if (merged.status !== 0) return mergeFailure(merged, 'the base conflicts with the integration branch; a person resolves it', { tip, base: baseSha });
  const commit = git(root, ['commit-tree', merged.stdout.trim().split('\n')[0], '-p', tip, '-p', baseSha,
    '-m', `Merge ${flags.base} into ${integration}`]).trim();
  if (!recordStep(root, { schemaVersion: 1, kind: 'sync', from: tip, head: commit, base: baseSha,
    at: new Date().toISOString() })) return refuse(`${commit} is already recorded as another step`);
  git(root, ['update-ref', '-m', `void-autopilot: sync ${flags.base}`, `refs/heads/${integration}`, commit, tip]);
  return { ok: true, tip: commit, synced: true };
}

/** `git merge-tree` exits 1 on a conflict; any other status is a Git failure, not a refusal. */
function mergeFailure(merged, reason, extra = {}) {
  if (merged.status === 1) return refuse(reason, extra);
  throw new Error(`git merge-tree failed: ${String(merged.stderr).trim()}`);
}

/**
 * Rebuilds a ticket's change alone on the base, for the pull request a person reviews: its
 * branch started from the local integration tip, so pushing it would carry every ticket
 * already landed. The change is the diff from the integration commit it contains to its head.
 */
export function isolate(root, flags) {
  required(flags, 'branch', 'integration', 'base', 'target');
  const ticket = checkTicket(flags.ticket);
  const target = checkBranch(flags.target);
  const head = rev(root, flags.branch);
  const from = git(root, ['merge-base', head, rev(root, flags.integration)]).trim();
  const baseSha = rev(root, flags.base);
  const merged = spawnSync('git', ['merge-tree', '--write-tree', '--no-messages', '--merge-base', from, baseSha, head],
    { cwd: root, encoding: 'utf8' });
  if (merged.status !== 0) return mergeFailure(merged, 'the ticket does not apply cleanly on the base; a person resolves it');
  // The worker's last commit is often its merge of the integration tip; name the change instead.
  const subject = git(root, ['log', '-1', '--no-merges', '--format=%s', `${from}..${head}`]).trim();
  if (subject === '') return refuse('the branch carries no change of its own over the integration branch');
  const commit = git(root, ['commit-tree', merged.stdout.trim().split('\n')[0], '-p', baseSha,
    '-m', `${subject}\n\nVoid-Ticket: ${ticket}`]).trim();
  const created = spawnSync('git', ['update-ref', `refs/heads/${target}`, commit, '0'.repeat(40)], { cwd: root });
  if (created.status !== 0) return refuse(`${target} already exists`);
  return { ok: true, ticket, branch: target, commit, files: touched(root, baseSha, commit) };
}

/** Walks the integration branch back to the base: every step must be a landing or a sync this loop recorded. */
function chain(root, baseSha, tip) {
  const steps = [];
  let current = tip;
  while (!isAncestor(root, current, baseSha)) {
    const step = readJson(state(root, 'landed', `${current}.json`));
    if (step === undefined || step === null || step.head !== current || !SHA.test(String(step.from)) || steps.length >= CHAIN_MAX) {
      return refuse(`${current} reached the integration branch without a recorded landing`, { unproven: current });
    }
    steps.push(step);
    current = sha(root, step.from);
  }
  return { ok: true, steps: steps.reverse() };
}

const ticketsOf = (steps) => {
  const tickets = new Map();
  for (const step of steps) if (step.kind === 'land') tickets.set(step.ticket, step);
  return [...tickets.values()].map(({ ticket, head, reviewedHead, mode }) => ({ ticket, head, reviewedHead, mode }));
};

/** The tickets landed on the integration branch, from the recorded chain of landings. */
export function frontier(root, { base, integration }) {
  const walked = chain(root, rev(root, base), rev(root, integration));
  return walked.ok ? { ok: true, tickets: ticketsOf(walked.steps) } : walked;
}

/** What the final pull request may carry: no protected path, and only recorded landings. */
export function publish(root, { base, integration }) {
  const baseSha = rev(root, base);
  const tip = rev(root, integration);
  const mergeBase = git(root, ['merge-base', baseSha, tip]).trim();
  const hits = protectedHits(root, baseSha, touched(root, mergeBase, tip));
  if (hits.length > 0) return refuse('the integration branch touches a protected path', { protected: hits });
  const walked = chain(root, baseSha, tip);
  return walked.ok ? { ok: true, integration, tip, tickets: ticketsOf(walked.steps) } : walked;
}

const COMMANDS = { start, worker, review, record, verify, land, sync, isolate, frontier, publish };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2), ({ command, flags }) => {
    const run = COMMANDS[command];
    if (run === undefined) throw new Error(`usage: integrate.mjs ${Object.keys(COMMANDS).join('|')} [flags]`);
    return run(process.cwd(), flags);
  });
}
