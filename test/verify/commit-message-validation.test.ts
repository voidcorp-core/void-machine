// @test-resource subprocess
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, expect, it } from 'vitest';

const roots: string[] = [];
const config = resolve('commitlint.config.cjs');
const hooks = resolve('.githooks');
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function consumer() {
  const root = mkdtempSync(join(tmpdir(), 'void-commitlint-'));
  roots.push(root);
  writeFileSync(join(root, 'package.json'), '{"private":true}');
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'junction');
  if (existsSync(config)) copyFileSync(config, join(root, 'commitlint.config.cjs'));
  return root;
}

function commit(message: string) {
  const root = consumer();
  const init = spawnSync('git', ['init', '--quiet'], { cwd: root, encoding: 'utf8', timeout: 10_000 });
  expect(init.status, init.stderr).toBe(0);
  const result = spawnSync('git', [
    '-c', `core.hooksPath=${hooks}`, '-c', 'user.name=Commit proof',
    '-c', 'user.email=proof@example.invalid', '-c', 'commit.gpgsign=false',
    'commit', '--allow-empty', '-m', message,
  ], { cwd: root, encoding: 'utf8', timeout: 20_000 });
  expect(result.error).toBeUndefined();
  return { status: result.status, output: result.stdout + result.stderr };
}

it.each([
  ['invented type', 'improve(core): validate messages', 'type-enum'],
  ['missing subject', 'fix(core):', 'subject-empty'],
  ['missing format', 'fix broken messages', 'type-empty'],
  ['long header', `fix(core): ${'x'.repeat(70)}`, 'header-max-length'],
])('rejects a commit with %s through the real Git hook', (_kind, message, rule) => {
  const result = commit(`${message}\n\nKeep release metadata reliable.`);
  expect(result.output).toContain(rule);
  expect(result.status).not.toBe(0);
});

it.each([
  'fix(core): validate commit messages\n\nKeep release metadata reliable.',
  'feat(api)!: remove obsolete command\n\nUse the supported interface.\n\nBREAKING CHANGE: use the replacement command.',
])('accepts a conventional commit through the real Git hook', (message) => {
  const result = commit(message);
  expect(result.status, result.output).toBe(0);
});


it.each([
  ['fix(core): validate titles', true],
  ['feat(api)!: remove obsolete command', true],
  ['improve(core): validate titles', false],
  ['fix(core):', false],
  ['fix broken titles', false],
  ['fix(core): keep $(touch injected) literal', true],
  ['fix(core): keep `touch injected` literal', true],
])('checks the PR title as data: %s', (title, accepted) => {
  const workflow = readFileSync(resolve('.github/workflows/ci.yml'), 'utf8');
  const step = /- name: Validate pull request title\n([\s\S]*?)\n      - /.exec(workflow)?.[1];
  expect(step).toBeDefined();
  const command = /run: (.+)/.exec(step ?? '')?.[1];
  expect(command).toBeDefined();
  if (!command) throw new Error('Missing PR title validation command');
  expect(step).toContain("github.event_name == 'pull_request'");
  expect(step).toContain('PR_TITLE: ${{ github.event.pull_request.title }}');
  const root = consumer();
  const result = spawnSync('sh', ['-c', command], {
    cwd: root, encoding: 'utf8', timeout: 20_000,
    env: { ...process.env, PR_TITLE: title },
  });
  expect(result.error).toBeUndefined();
  expect(result.status === 0, result.stdout + result.stderr).toBe(accepted);
  expect(existsSync(join(root, 'injected'))).toBe(false);
});
