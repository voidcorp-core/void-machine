// The Git state every worktree of a repository shares, fingerprinted around one unit.
//
// A worktree isolates the working tree, the index and HEAD, and nothing else. The local
// config (with the files it includes), the stash, tags, notes, remotes, the local refs of
// the protected branches, replacement refs, and the hooks and info folders of the common
// Git directory are one set for every worktree. A unit that wrote there changed what
// every neighbour runs against, whatever its own diff shows. `before` records that set once
// per ticket; `after` refuses the unit when it changed, or when the worker's branch reached
// a remote.
//
// Digests only, never content: the local config can hold a credential in a remote URL.
// Usage: node fingerprint.mjs before|after --ticket <id> [--protect a,b] [--branch <worker>]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, linkSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// `mainWorktree`: with per-worktree config on, the coordinator's checkout also reads
// `<common>/config.worktree`, which `git config --local` leaves out.
export const PARTS = ['config', 'mainWorktree', 'stash', 'tags', 'notes', 'remotes', 'bases', 'replace', 'hooks', 'info'];
const TICKET = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const BRANCH = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,254}$/;
const SHARED_FILES_MAX = 512;

export function git(root, args, input) {
  const run = spawnSync('git', args, { cwd: root, encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${(run.stderr || '').trim()}`);
  return run.stdout;
}

/** The folder this harness keeps its autopilot state in: shared by every worktree, never versioned. */
export function stateDir(root) {
  return join(git(root, ['rev-parse', '--path-format=absolute', '--git-common-dir']).trim(), 'void-autopilot');
}

export function checkTicket(ticket) {
  if (typeof ticket !== 'string' || !TICKET.test(ticket)) throw new Error(`invalid ticket id: ${ticket}`);
  return ticket;
}

export function checkBranch(branch) {
  if (typeof branch !== 'string' || !BRANCH.test(branch) || branch.includes('..')) throw new Error(`invalid branch: ${branch}`);
  return branch;
}

const sha256 = (content) => createHash('sha256').update(content).digest('hex');

/** One `<sha256> <path>` line per file, sorted; a link is read as its target, never followed. */
function folderDigests(folder, omitServerRefs) {
  if (!existsSync(folder)) return '';
  const entries = readdirSync(folder, { recursive: true, encoding: 'utf8' });
  if (entries.length > SHARED_FILES_MAX) throw new Error(`${folder} holds more than ${SHARED_FILES_MAX} entries`);
  return entries.flatMap((entry) => {
    const path = join(folder, entry);
    const stat = lstatSync(path);
    if (stat.isDirectory()) return [];
    // Git rebuilds this transport cache; only this regular root file is exempt.
    if (omitServerRefs && entry === 'refs' && stat.isFile()) return [];
    const content = stat.isSymbolicLink() ? `link:${readlinkSync(path)}` : readFileSync(path);
    return [`${sha256(content)} ${relative(folder, path)}`];
  }).sort().join('\n');
}

/**
 * Units in flight set and drop the upstream of their own branches (`worktree add -b`), so
 * `branch.<name>.remote` and `.merge` count only for the protected branches, where the same
 * keys would make the next pull merge a worker's branch.
 */
function sharedConfig(config, protectedBranches) {
  return config.split('\n').filter((line) => {
    const equals = line.indexOf('=');
    const key = equals === -1 ? line : line.slice(0, equals);
    const branch = /^branch\.(.+)\.(?:remote|merge)$/.exec(key)?.[1];
    return branch === undefined || protectedBranches.includes(branch);
  }).join('\n');
}

/** The digest of each shared part. Remote-tracking refs are left out: any fetch moves them. */
export function fingerprintOf(root, protectedBranches) {
  if (protectedBranches.length === 0) throw new Error('name at least one protected branch');
  const refs = (...patterns) => git(root, ['for-each-ref', '--format=%(objectname) %(refname)', ...patterns]);
  const common = git(root, ['rev-parse', '--path-format=absolute', '--git-common-dir']).trim();
  const reading = {
    // `--includes`: `--local` alone skips the files `include.path` names.
    config: sharedConfig(git(root, ['config', '--local', '--includes', '--list']), protectedBranches),
    mainWorktree: existsSync(join(common, 'config.worktree')) ? readFileSync(join(common, 'config.worktree'), 'utf8') : '',
    stash: git(root, ['stash', 'list', '--format=%H']),
    tags: refs('refs/tags'),
    notes: refs('refs/notes'),
    remotes: git(root, ['remote', '-v']),
    bases: refs(...protectedBranches.map((name) => `refs/heads/${checkBranch(name)}`)),
    replace: refs('refs/replace'),
    hooks: folderDigests(join(common, 'hooks'), false),
    info: folderDigests(join(common, 'info'), true),
  };
  return Object.fromEntries(PARTS.map((part) => [part, sha256(reading[part])]));
}

/** Remote-tracking refs that carry the worker's branch: the trace a push leaves. */
export function pushedRefs(root, branch) {
  return git(root, ['for-each-ref', '--format=%(refname)', 'refs/remotes'])
    .split('\n').filter((ref) => ref !== '' && ref.split('/').slice(3).join('/') === branch);
}

const recordPath = (root, ticket) => join(stateDir(root), 'fingerprints', `${checkTicket(ticket)}.json`);

/**
 * Writes a record once and whole: the content goes to a private file first, then a hard link
 * creates the name atomically. An interrupted write leaves no truncated record behind, and a
 * second writer gets `false` instead of replacing the first.
 */
export function writeOnce(path, value) {
  mkdirSync(join(path, '..'), { recursive: true });
  const draft = `${path}.${process.pid}.${Date.now()}.draft`;
  writeFileSync(draft, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx' });
  try {
    linkSync(draft, path);
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  } finally {
    unlinkSync(draft);
  }
}

/** Records the shared state a unit starts from. Written once: a unit cannot re-record what it left. */
export function before(root, ticket, protectedBranches) {
  protectedBranches.forEach(checkBranch);
  // A remote-tracking name would read `refs/heads/origin/...`, which does not exist, and leave
  // the local branch it meant unguarded.
  const remotes = git(root, ['remote']).split('\n').filter(Boolean);
  const tracking = protectedBranches.find((name) => ['refs/', 'heads/', 'remotes/'].some((prefix) => name.startsWith(prefix))
    || remotes.some((remote) => name.startsWith(`${remote}/`)));
  if (tracking !== undefined) throw new Error(`${tracking} is not a short local branch name; --protect takes local branch names`);
  const record = { schemaVersion: 1, protectedBranches, digests: fingerprintOf(root, protectedBranches) };
  if (!writeOnce(recordPath(root, ticket), record)) throw new Error(`a baseline is already recorded for ${ticket}`);
  return record;
}

/** A baseline read back is believed only in its exact shape. */
function admitBaseline(value) {
  const branches = value?.protectedBranches;
  return value?.schemaVersion === 1 && Array.isArray(branches) && branches.length > 0
    && branches.every((name) => typeof name === 'string' && BRANCH.test(name))
    && PARTS.every((part) => typeof value.digests?.[part] === 'string' && /^[0-9a-f]{64}$/.test(value.digests[part]));
}

/** What changed since the baseline, and any remote ref the worker's branch reached. */
export function after(root, ticket, branch) {
  const path = recordPath(root, ticket);
  if (!existsSync(path)) return { ok: false, reason: `no baseline recorded for ${ticket}`, changed: [], pushed: [] };
  let record;
  try {
    record = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    record = undefined;
  }
  if (!admitBaseline(record)) return { ok: false, reason: `the baseline recorded for ${ticket} is malformed`, changed: [], pushed: [] };
  const now = fingerprintOf(root, record.protectedBranches);
  const changed = PARTS.filter((part) => record.digests[part] !== now[part]);
  const pushed = branch === undefined ? [] : pushedRefs(root, checkBranch(branch));
  const ok = changed.length === 0 && pushed.length === 0;
  return { ok, changed, pushed, ...(ok ? {} : { reason: 'the shared Git state changed or the branch reached a remote' }) };
}

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  const flags = {};
  for (let index = 0; index < rest.length; index += 1) {
    const key = rest[index];
    if (key === '--') { flags['--'] = rest.slice(index + 1); break; }
    if (!key.startsWith('--')) throw new Error(`unexpected argument: ${key}`);
    const value = rest[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`${key} needs a value`);
    flags[key.slice(2)] = value;
    index += 1;
  }
  return { command, flags };
}

export function main(argv, run) {
  try {
    const result = run(parseArgs(argv));
    process.stdout.write(`${JSON.stringify(result)}\n`);
    process.exitCode = result.ok === false ? 1 : 0;
  } catch (error) {
    process.stdout.write(`${JSON.stringify({ ok: false, reason: error.message })}\n`);
    process.exitCode = 2;
  }
}

/**
 * Whether this module is the script Node was asked to run. Both sides are resolved: a skill is
 * often reached through a link (`.claude/skills`, macOS `/var` -> `/private/var`), and a plain
 * comparison would then exit 0 having done nothing.
 */
export function isEntry(moduleUrl) {
  if (process.argv[1] === undefined) return false;
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(moduleUrl)); }
  catch { return false; }
}

if (isEntry(import.meta.url)) {
  main(process.argv.slice(2), ({ command, flags }) => {
    const root = process.cwd();
    if (command === 'before') {
      const record = before(root, flags.ticket, (flags.protect ?? '').split(',').filter(Boolean));
      return { ok: true, protectedBranches: record.protectedBranches };
    }
    if (command === 'after') return after(root, checkTicket(flags.ticket), flags.branch);
    throw new Error('usage: fingerprint.mjs before|after --ticket <id> [--protect a,b] [--branch <worker>]');
  });
}
