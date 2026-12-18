import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

// The check runs through the exact SessionStart command void-setup writes,
// against a local stand-in for the GitHub releases API that counts requests.
const SKILL = join(import.meta.dirname, '../../packages/core/src/skills/void-setup');
const HOOKS = JSON.parse(readFileSync(join(SKILL, 'scripts/version-hooks.json'), 'utf8'));
const command = (runtime: 'claude' | 'codex'): string => HOOKS[runtime].SessionStart[0].hooks[0].command;

let server: Server;
let api = '';
let requests = 0;
let reply: { status: number; body: unknown; delayMs: number } = { status: 200, body: {}, delayMs: 0 };

beforeAll(async () => {
  server = createServer((request, response) => {
    requests += 1;
    expect(request.url).toBe('/repos/acme/harness/releases/latest');
    setTimeout(() => {
      response.writeHead(reply.status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(reply.body));
    }, reply.delayMs);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  api = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  requests = 0;
  reply = { status: 200, body: { tag_name: 'v9.1.0' }, delayMs: 0 };
});

const git = (cwd: string, ...args: string[]) =>
  spawnSync('git', ['-c', 'user.email=t@example.invalid', '-c', 'user.name=t', ...args], { cwd, encoding: 'utf8' });

function project(ref: string | null = 'v9.0.0', install = true): { dir: string; cache: string } {
  const dir = mkdtempSync(join(tmpdir(), 'version-check-'));
  const cache = mkdtempSync(join(tmpdir(), 'version-cache-'));
  dirs.push(dir, cache);
  git(dir, 'init', '-q');
  mkdirSync(join(dir, '.claude'));
  writeFileSync(join(dir, '.claude/keep'), '');
  const entry = (name: string) => [name, { source: 'acme/harness', sourceType: 'github', ...(ref ? { ref } : {}) }];
  writeFileSync(join(dir, 'skills-lock.json'), JSON.stringify({
    version: 2, skills: Object.fromEntries([entry('void-setup'), entry('void-tdd')]),
  }));
  if (install) {
    const scripts = join(dir, '.agents/skills/void-setup/scripts');
    mkdirSync(scripts, { recursive: true });
    copyFileSync(join(SKILL, 'scripts/version-check.mjs'), join(scripts, 'version-check.mjs'));
  }
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'init');
  return { dir, cache };
}

interface Run { readonly status: number | null; readonly stdout: string; readonly elapsed: number }

function run(target: { dir: string; cache: string }, options: { env?: Record<string, string>; payload?: object } = {}): Promise<Run> {
  const env: Record<string, string | undefined> = { ...process.env, XDG_CACHE_HOME: target.cache, SKILLS_VERSION_CHECK_API: api };
  delete env['CI'];
  delete env['GITHUB_ACTIONS'];
  Object.assign(env, options.env);
  const started = Date.now();
  return new Promise((done) => {
    const child = spawn('/bin/sh', ['-c', command('claude')], { cwd: target.dir, env });
    let stdout = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.on('close', (status) => done({ status, stdout, elapsed: Date.now() - started }));
    child.stdin.end(JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup', ...options.payload }));
  });
}

const notice = (result: Run): string | undefined =>
  result.stdout.trim() === '' ? undefined : JSON.parse(result.stdout).hookSpecificOutput.additionalContext;
const cacheFile = (cache: string) => join(cache, 'skills-version-check', 'acme__harness.json');

describe('version check through the SessionStart hook command', () => {
  it('proposes the exact pinned update once, then answers from the daily cache', async () => {
    reply = { status: 200, body: { tag_name: 'v9.1.0' }, delayMs: 0 };
    const target = project();
    const first = await run(target);
    expect(first.status).toBe(0);
    expect(notice(first)).toContain('npx skills add acme/harness@v9.1.0 -s void-setup void-tdd -a claude-code -y');
    expect(notice(first)).toContain('explicit yes');
    expect(notice(await run(target))).toBe(notice(first));
    expect(requests).toBe(1);
  });

  it('stays silent when the pin is current', async () => {
    reply = { status: 200, body: { tag_name: 'v9.0.0' }, delayMs: 0 };
    const result = await run(project());
    expect(result.stdout).toBe('');
    expect(requests).toBe(1);
  });

  it('gives up silently inside two seconds when the network hangs, and waits a day to retry', async () => {
    // The script stops itself at two seconds; the bound only proves it never waits for the reply.
    reply = { status: 200, body: { tag_name: 'v9.1.0' }, delayMs: 10_000 };
    const target = project();
    const slow = await run(target);
    expect(slow.status).toBe(0);
    expect(slow.stdout).toBe('');
    expect(slow.elapsed).toBeLessThan(5000);
    await run(target);
    expect(requests).toBe(1);
  });

  it('stays silent offline', async () => {
    const target = project();
    const result = await run(target, { env: { SKILLS_VERSION_CHECK_API: 'http://127.0.0.1:9' } });
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
  });

  it('keeps the last known release when a daily refresh fails, and leaves no lock behind', async () => {
    const target = project();
    mkdirSync(join(target.cache, 'skills-version-check'), { recursive: true });
    writeFileSync(cacheFile(target.cache), JSON.stringify({ checkedAt: Date.now() - 2 * 86_400_000, latest: 'v9.1.0' }));
    reply = { status: 503, body: {}, delayMs: 0 };
    expect(notice(await run(target))).toContain('acme/harness@v9.1.0');
    expect(requests).toBe(1);
    expect(JSON.parse(readFileSync(cacheFile(target.cache), 'utf8')).latest).toBe('v9.1.0');
    expect(readdirSync(join(target.cache, 'skills-version-check'))).toEqual(['acme__harness.json']);
  });

  it('distrusts a cache stamped in the future', async () => {
    const target = project();
    mkdirSync(join(target.cache, 'skills-version-check'), { recursive: true });
    writeFileSync(cacheFile(target.cache), JSON.stringify({ checkedAt: Date.now() + 3_600_000, latest: 'v9.0.0' }));
    expect(notice(await run(target))).toContain('v9.1.0');
    expect(requests).toBe(1);
  });

  it('leaves the network alone while another session holds the check', async () => {
    const target = project();
    mkdirSync(join(target.cache, 'skills-version-check'), { recursive: true });
    writeFileSync(`${cacheFile(target.cache)}.lock`, '');
    expect((await run(target)).stdout).toBe('');
    expect(requests).toBe(0);
  });

  it.each([
    ['in CI', { env: { CI: 'true' } }],
    ['in a spawned worker', { payload: { agent_id: 'worker-1' } }],
  ])('does nothing %s', async (_label, options) => {
    const result = await run(project(), options);
    expect(result.stdout).toBe('');
    expect(requests).toBe(0);
  });

  it('does nothing on a dirty tree, an unpinned install or a missing script', async () => {
    const dirty = project();
    writeFileSync(join(dirty.dir, 'wip.txt'), 'in progress\n');
    for (const target of [dirty, project(null), project('v9.0.0', false)]) {
      const result = await run(target);
      expect(result.status).toBe(0);
      expect(result.stdout).toBe('');
    }
    expect(requests).toBe(0);
  });
});

describe('version check hook declarations', () => {
  it('runs one fixed command on both runtimes, free of shell expansion characters', () => {
    expect(command('claude')).toBe(command('codex'));
    expect(command('claude')).not.toMatch(/[$`%]/);
    expect(HOOKS.claude.SessionStart[0].matcher).toBe('startup');
    expect(HOOKS.codex.SessionStart[0].matcher).toBe('startup');
  });
});
