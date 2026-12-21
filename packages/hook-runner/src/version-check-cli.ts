// Entry of the bundled version check shipped in void-setup/scripts, run at the
// start of a Claude or Codex session. It only ever proposes: every failure,
// skip or timeout ends silently with exit 0, inside two seconds in total.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { discoverProjectRoot } from './enforcement/hook-input.js';
import {
  type CacheEntry, freshCache, knownLatest, latestTag, lockedHarness, skipReason, updateNotice,
} from './version-check/check.js';

// Two seconds end to end: Node and the loader start before this module is evaluated.
const BUDGET_MS = 1800;
const LOCK_STALE_MS = 10_000;
const started = Date.now();
const remaining = (): number => BUDGET_MS - (Date.now() - started);
// The bound holds even if a socket or a child keeps the event loop alive.
setTimeout(() => process.exit(0), BUDGET_MS).unref();

/** The public API, or a loopback stand-in for tests; nothing else can redirect the request. */
function apiBase(): string {
  const override = process.env['SKILLS_VERSION_CHECK_API']?.trim() ?? '';
  return /^http:\/\/127\.0\.0\.1:\d+$/.test(override) ? override : 'https://api.github.com';
}

function cacheFile(source: string): string | undefined {
  const xdg = process.env['XDG_CACHE_HOME']?.trim();
  const home = process.env['HOME']?.trim() || process.env['USERPROFILE']?.trim();
  const base = xdg ? xdg : home ? join(home, '.cache') : undefined;
  return base === undefined ? undefined : join(base, 'skills-version-check', `${source.replace('/', '__')}.json`);
}

function readJson(path: string): unknown {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return undefined; }
}

function cleanTree(root: string): boolean {
  // --no-optional-locks: a read-only check never takes the index lock from the person's own git.
  const status = spawnSync('git', ['--no-optional-locks', 'status', '--porcelain'], {
    cwd: root, encoding: 'utf8', timeout: Math.max(1, remaining()), stdio: ['ignore', 'pipe', 'ignore'],
  });
  return status.status === 0 && status.stdout.trim() === '';
}

/** One session checks at a time; a lock older than ten seconds was abandoned. */
function acquire(lock: string): boolean {
  try {
    writeFileSync(lock, '', { flag: 'wx' });
    return true;
  } catch {
    try {
      if (Date.now() - statSync(lock).mtimeMs < LOCK_STALE_MS) return false;
      unlinkSync(lock);
      writeFileSync(lock, '', { flag: 'wx' });
      return true;
    } catch {
      return false;
    }
  }
}

async function fetchLatest(source: string): Promise<string | undefined> {
  try {
    const response = await fetch(`${apiBase()}/repos/${source}/releases/latest`, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'skills-version-check' },
      signal: AbortSignal.timeout(Math.max(1, remaining() - 100)),
    });
    return response.ok ? latestTag(await response.json()) : undefined;
  } catch {
    return undefined;
  }
}

async function latestRelease(source: string): Promise<string | undefined> {
  const file = cacheFile(source);
  if (file === undefined) return undefined;
  const stored = readJson(file);
  const cached = freshCache(stored, Date.now());
  if (cached !== undefined) return cached.latest;
  mkdirSync(dirname(file), { recursive: true });
  const lock = `${file}.lock`;
  if (!acquire(lock)) return undefined;
  try {
    // An attempt is recorded even when it found nothing: offline costs one try a day.
    // A failed refresh keeps the release an earlier day found, rather than hiding it.
    const latest = await fetchLatest(source) ?? knownLatest(stored);
    const entry: CacheEntry = latest === undefined ? { checkedAt: Date.now() } : { checkedAt: Date.now(), latest };
    writeFileSync(`${file}.tmp`, JSON.stringify(entry));
    renameSync(`${file}.tmp`, file);
    return latest;
  } finally {
    try { unlinkSync(lock); } catch { /* already gone */ }
  }
}

async function readPayload(): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += (chunk as Buffer).byteLength;
    if (size > 64 * 1024) return undefined;
    chunks.push(chunk as Buffer);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return undefined; }
}

async function main(): Promise<void> {
  if (skipReason(process.env, await readPayload()) !== undefined) return;
  const root = discoverProjectRoot(process.cwd());
  const harness = lockedHarness(readJson(join(root, 'skills-lock.json')));
  if (harness === undefined || !cleanTree(root)) return;
  const latest = await latestRelease(harness.source);
  const agents = [['claude-code', '.claude'], ['codex', '.codex']]
    .filter(([, marker]) => existsSync(join(root, marker ?? '')))
    .map(([agent]) => agent ?? '');
  const notice = updateNotice(harness, latest, agents.length > 0 ? agents : ['claude-code', 'codex']);
  if (notice !== undefined && remaining() > 0) {
    process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: notice } })}\n`);
  }
}

try {
  await main();
} catch {
  // Silent by contract: a version check never disturbs the session it runs in.
}
