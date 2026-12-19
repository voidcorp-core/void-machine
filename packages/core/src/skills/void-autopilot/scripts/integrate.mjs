// Local integration for the autopilot: each ticket lands on a local integration branch by
// fast-forward, after an independent review bound to its exact commit and green checks on
// that commit. Nothing here pushes or merges remotely; the run ends with one pull request a
// person or the merge queue decides. Node and Git only. See adr:559cdd1c.
//
// Commands (JSON on stdout; exit 0 ok, 1 refused, 2 usage or Git error):
//   start    --integration <branch> --base <ref>
//   worker   --ticket <id> --branch <b> --integration <i> --path <dir> --protect <a,b>
//   review   --ticket <id> --branch <b> --integration <i> --path <dir>
//   record   --ticket <id> --head <sha> --integration-tip <sha> --path <dir> --writer <id> --reviewer <id> --verdict <file>
//   verify   --path <dir> -- <command...>
//   land     --ticket <id> --branch <b> --integration <i> --expect-tip <sha>
//   frontier --base <ref> --integration <i>
//   publish  --base <ref> --integration <i>
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, checkBranch, checkTicket, git, main, stateDir } from './fingerprint.mjs';

/**
 * What the loop never lands itself: what judges a change, what runs it, and what a reviewer
 * loads from the worktree it reads. A ticket touching one goes to a person in its own pull
 * request. `.void/config.json` `autopilot.protectedPaths` adds to this floor; nothing removes.
 */
export const PROTECTED_FLOOR = ['.github/**', '.gitlab-ci.yml', '.void/**', '.agents/**', '.claude/**', '.codex/**',
  '.mcp.json', '.githooks/**', '.husky/**', 'AGENTS.md', 'CLAUDE.md'];
const SHA = /^[0-9a-f]{40}$/;
// A transport no helper serves: Git refuses at once, without a network lookup.
const PUSH_REFUSED = 'autopilot-push-refused::worker-is-commit-only';

const rev = (root, ref) => git(root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).trim();
const isAncestor = (root, older, newer) =>
  spawnSync('git', ['merge-base', '--is-ancestor', older, newer], { cwd: root }).status === 0;
const lines = (text) => text.split('\n').filter((line) => line !== '');
const refuse = (reason, extra = {}) => ({ ok: false, reason, ...extra });
const required = (flags, ...names) => {
  for (const name of names) if (typeof flags[name] !== 'string' || flags[name] === '') throw new Error(`--${name} is required`);
};

/** `**` crosses folders, `*` does not; a pattern without a slash still names a path from the root. */
export function matches(pattern, path) {
  const source = pattern.split('**').map((part) => part.split('*')
    .map((piece) => piece.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*');
  return new RegExp(`^${source}$`).test(path);
}

/** Files a diff touches; a rename counts by its source and its destination. */
export function touched(root, from, to) {
  return [...new Set(lines(git(root, ['diff', '--name-status', '-M', from, to]))
    .flatMap((line) => line.split('\t').slice(1)))].sort();
}

/** The floor plus what the integration tip's own config adds: never the worker's copy. */
function protectedPaths(root, tip) {
  const shown = spawnSync('git', ['show', `${tip}:.void/config.json`], { cwd: root, encoding: 'utf8' });
  let added = [];
  if (shown.status === 0) {
    const extra = JSON.parse(shown.stdout)?.autopilot?.protectedPaths;
    if (Array.isArray(extra)) added = extra.filter((item) => typeof item === 'string');
  }
  return [...PROTECTED_FLOOR, ...added];
}

const protectedHits = (root, tip, files) => {
  const patterns = protectedPaths(root, tip);
  return files.filter((file) => patterns.some((pattern) => matches(pattern, file)));
};

/** `--verbatim`: whitespace is code in Python, YAML and Makefiles, so it must change the id. */
export function patchId(root, from, to) {
  const diff = git(root, ['diff', '--binary', from, to]);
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
  let file = '';
  let line = 0;
  for (const text of git(root, ['diff', '-U0', from, to]).split('\n')) {
    if (text.startsWith('+++ ')) { file = text.slice(4).replace(/^b\//, ''); continue; }
    if (text.startsWith('--- ')) continue;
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

function writeOnce(path, value) {
  mkdirSync(join(path, '..'), { recursive: true });
  try {
    writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx' });
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

const readJson = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined);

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
  const hits = protectedHits(root, tip, files);
  return { ok: true, ticket, head, integrationTip: tip, path: dir, files, protected: hits,
    diff: `git diff ${tip} ${head}`, weakening: weakening(root, tip, head) };
}

/** Admits the reviewer's answer: a verdict must agree with its own findings. */
export function admitVerdict(value) {
  if (value === null || typeof value !== 'object' || !Array.isArray(value.findings)) return refuse('the verdict carries no findings list');
  if (!['pass', 'changes-requested'].includes(value.verdict)) return refuse('the reviewer gave no verdict');
  const blocking = value.findings.filter((finding) => finding?.classification === 'blocking');
  if (blocking.some((finding) => typeof finding.summary !== 'string' || typeof finding.consequence !== 'string'
    || finding.summary === '' || finding.consequence === '')) {
    return refuse('a blocking finding needs a summary and a concrete consequence');
  }
  if (value.verdict === 'pass' && blocking.length > 0) return refuse('the verdict passes but lists blocking findings');
  if (value.verdict === 'changes-requested' && blocking.length === 0) return refuse('the verdict asks for changes but lists none');
  return { ok: true, clean: blocking.length === 0, blocking: blocking.length };
}

export function record(root, flags) {
  required(flags, 'head', 'integration-tip', 'path', 'writer', 'reviewer', 'verdict');
  const ticket = checkTicket(flags.ticket);
  const head = flags.head;
  const tip = flags['integration-tip'];
  if (!SHA.test(head) || !SHA.test(tip)) return refuse('--head and --integration-tip must be full commit ids');
  if (flags.writer === flags.reviewer) return refuse('the reviewer must not be the writer');
  const dir = absolute(flags.path);
  if (rev(dir, 'HEAD') !== head) return refuse(`the review worktree moved away from ${head}`);
  if (!clean(dir)) return refuse('the review worktree was written to; a reviewer reads only');
  const verdict = JSON.parse(readFileSync(flags.verdict, 'utf8'));
  const admission = admitVerdict(verdict);
  if (!admission.ok) return admission;
  const value = { schemaVersion: 1, ticket, head, integrationTip: tip, patchId: patchId(root, tip, head),
    files: touched(root, tip, head), writer: flags.writer, reviewer: flags.reviewer, clean: admission.clean,
    verdict, recordedAt: new Date().toISOString() };
  const path = state(root, 'reviews', ticket, `${head}.json`);
  if (!writeOnce(path, value)) return refuse(`a verdict is already recorded for ${ticket} at ${head}; verdicts are immutable`);
  const reviews = readdirSync(state(root, 'reviews', ticket)).map((name) => readJson(state(root, 'reviews', ticket, name)));
  return { ok: true, ticket, head, clean: admission.clean, blocking: admission.blocking,
    roundsBlocked: reviews.filter((item) => item.clean === false).length, path };
}

export function verify(root, flags) {
  required(flags, 'path');
  const command = flags['--'];
  if (!Array.isArray(command) || command.length === 0) throw new Error('give the verification command after --');
  const dir = absolute(flags.path);
  const head = rev(dir, 'HEAD');
  if (!clean(dir)) return refuse('commit or discard changes before verifying');
  const run = spawnSync(command[0], command.slice(1), { cwd: dir, stdio: 'inherit' });
  if (rev(dir, 'HEAD') !== head || !clean(dir)) return refuse('the verification changed the worktree; its result proves nothing');
  if (run.status !== 0) return refuse(`the verification failed with status ${run.status}`, { head });
  writeOnce(state(root, 'verifications', `${head}.json`), { schemaVersion: 1, head, command, at: new Date().toISOString() });
  return { ok: true, head };
}

/** The verdict that holds this head: its own, or one whose change is the same, byte for byte, on an untouched ground. */
function reviewFor(root, ticket, head, tip) {
  const own = readJson(state(root, 'reviews', ticket, `${head}.json`));
  if (own !== undefined) return own.clean ? { ok: true, mode: 'exact', record: own } : refuse('the review of this head blocks');
  const folder = state(root, 'reviews', ticket);
  const candidates = existsSync(folder) ? readdirSync(folder).map((name) => readJson(join(folder, name))) : [];
  const id = patchId(root, tip, head);
  for (const candidate of candidates.filter((item) => item.clean && item.patchId === id)) {
    const moved = touched(root, candidate.integrationTip, tip);
    if (!moved.some((file) => candidate.files.includes(file))) return { ok: true, mode: 'reused', record: candidate };
  }
  return refuse('no clean verdict holds this head; review it');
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
  const trailer = git(root, ['log', '-1', '--format=%(trailers:key=Void-Ticket,valueonly)', head]).trim();
  if (!lines(trailer).includes(ticket)) return refuse(`the last commit must carry the trailer Void-Ticket: ${ticket}`);
  const hits = protectedHits(root, tip, touched(root, tip, head));
  if (hits.length > 0) return refuse('a protected path goes to a person in its own pull request', { protected: hits });
  if (readJson(state(root, 'verifications', `${head}.json`)) === undefined) return refuse('no green verification is recorded for this head');
  const shared = after(root, ticket, branch);
  if (!shared.ok) return refuse(shared.reason, { changed: shared.changed, pushed: shared.pushed });
  const held = reviewFor(root, ticket, head, tip);
  if (!held.ok) return held;
  // Compare-and-swap: Git refuses when the branch no longer points at the tip read above.
  git(root, ['update-ref', '-m', `void-autopilot: land ${ticket}`, `refs/heads/${integration}`, head, tip]);
  writeOnce(state(root, 'landed', `${ticket}.json`), { schemaVersion: 1, ticket, head, integration,
    review: held.record.head, mode: held.mode, at: new Date().toISOString() });
  return { ok: true, ticket, head, mode: held.mode, reviewedHead: held.record.head };
}

/** The tickets on the integration branch, from the trailers of its own history. */
export function frontier(root, { base, integration }) {
  const log = git(root, ['log', '--format=%H%x00%(trailers:key=Void-Ticket,valueonly)%x1e', `${rev(root, base)}..${rev(root, integration)}`]);
  const tickets = new Map();
  for (const entry of log.split('\x1e')) {
    const [sha, trailers = ''] = entry.trim().split('\0');
    for (const ticket of lines(trailers.trim())) if (!tickets.has(ticket)) tickets.set(ticket, sha);
  }
  return { ok: true, tickets: [...tickets].map(([ticket, commit]) => ({ ticket, commit })) };
}

/** What the final pull request may carry: no protected path, every ticket with its review. */
export function publish(root, { base, integration }) {
  const baseSha = rev(root, base);
  const tip = rev(root, integration);
  const mergeBase = git(root, ['merge-base', baseSha, tip]).trim();
  const hits = protectedHits(root, baseSha, touched(root, mergeBase, tip));
  if (hits.length > 0) return refuse('the integration branch touches a protected path', { protected: hits });
  const tickets = frontier(root, { base, integration }).tickets.map(({ ticket, commit }) => {
    const landed = readJson(state(root, 'landed', `${checkTicket(ticket)}.json`));
    return { ticket, commit, reviewedHead: landed?.review, mode: landed?.mode };
  });
  const unproven = tickets.filter((item) => item.reviewedHead === undefined).map((item) => item.ticket);
  if (unproven.length > 0) return refuse('tickets reached the branch without a recorded landing', { unproven });
  return { ok: true, integration, tip, tickets };
}

const COMMANDS = { start, worker, review, record, verify, land, frontier, publish };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2), ({ command, flags }) => {
    const run = COMMANDS[command];
    if (run === undefined) throw new Error(`usage: integrate.mjs ${Object.keys(COMMANDS).join('|')} [flags]`);
    return run(process.cwd(), flags);
  });
}
