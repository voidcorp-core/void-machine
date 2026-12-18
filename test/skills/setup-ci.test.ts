/**
 * void-setup proposes a CI workflow that runs the checks the project already defines,
 * through its own package manager, on GitHub only. It writes the whole file and marks
 * it as managed; deleting that mark hands the file to the person, and setup then
 * leaves it alone. The pinned actions are the ones this repository's CI runs.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SCRIPT = join(ROOT, 'packages/core/src/skills/void-setup/scripts/configure.mjs');
const YAML = createRequire(join(ROOT, 'packages/cli/package.json'))('yaml');
const WORKFLOW = '.github/workflows/checks.yml';

const GLOBAL = join(mkdtempSync(join(tmpdir(), 'setup-ci-gitconfig-')), 'config');
writeFileSync(GLOBAL, '');
const { GIT_DIR, GIT_WORK_TREE, GIT_TEMPLATE_DIR, GIT_INDEX_FILE, ...inherited } = process.env;
const ENV = { ...inherited, GIT_CONFIG_GLOBAL: GLOBAL, GIT_CONFIG_NOSYSTEM: '1' };
const git = (dir: string, ...args: string[]) => spawnSync('git', args, { cwd: dir, encoding: 'utf8', env: ENV });

const projects: string[] = [];
function project(files: Record<string, string>, remote: string | null = 'https://github.com/acme/harness.git'): string {
  const dir = mkdtempSync(join(tmpdir(), 'setup-ci-'));
  projects.push(dir);
  git(dir, 'init', '-q', '-b', 'trunk');
  if (remote) {
    git(dir, 'remote', 'add', 'origin', remote);
    git(dir, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/trunk');
  }
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}
afterEach(() => { for (const dir of projects.splice(0)) rmSync(dir, { recursive: true }); });

function configure(dir: string, ...args: string[]) {
  const run = spawnSync(process.execPath, [SCRIPT, '--runtimes', 'codex', ...args], { cwd: dir, encoding: 'utf8', env: ENV });
  return { status: run.status, stderr: run.stderr, out: JSON.parse(run.stdout) };
}
const change = (out: { changes: { path: string; action: string; reason?: string }[] }) =>
  out.changes.find((entry) => entry.path === WORKFLOW);
const PACKAGE = (extra: Record<string, unknown>) => JSON.stringify({ name: 'demo', private: true, ...extra });
const pins = () => Object.fromEntries([...readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8')
  .matchAll(/uses: ([\w-]+\/[\w-]+)@([0-9a-f]{40}) # (v\d+)/g)].map(([, action, sha, major]) => [action, `${action}@${sha} # ${major}`]));

describe('void-setup CI workflow', () => {
  it('runs the project\'s scripts with pnpm, pinned actions and read-only permissions', () => {
    const dir = project({
      'package.json': PACKAGE({ packageManager: 'pnpm@10.0.0', scripts: { lint: 'biome check', typecheck: 'tsc', test: 'vitest run', build: 'tsc -b', dev: 'vite' } }),
      'pnpm-lock.yaml': '',
      '.nvmrc': '24\n',
    });
    expect(change(configure(dir).out)?.action).toBe('create');
    expect(existsSync(join(dir, WORKFLOW))).toBe(false);

    expect(configure(dir, '--write').status).toBe(0);
    const text = readFileSync(join(dir, WORKFLOW), 'utf8');
    expect(text.startsWith('# void:managed')).toBe(true);
    const workflow = YAML.parse(text);
    expect(workflow.permissions).toEqual({ contents: 'read' });
    expect(workflow.on).toEqual({ pull_request: null, push: { branches: ['trunk'] } });
    const steps = workflow.jobs.checks.steps;
    const used = text.match(/uses: .*/g)?.map((line) => line.slice('uses: '.length));
    expect(used).toEqual([pins()['actions/checkout'], pins()['pnpm/action-setup'], pins()['actions/setup-node']]);
    expect(steps[0].with).toEqual({ 'persist-credentials': false });
    expect(steps[2].with).toEqual({ 'node-version-file': '.nvmrc', cache: 'pnpm' });
    expect(steps.slice(3).map((step: { run: string }) => step.run))
      .toEqual(['pnpm install --frozen-lockfile', 'pnpm run lint', 'pnpm run typecheck', 'pnpm run test', 'pnpm run build']);

    expect(change(configure(dir, '--write').out)?.action).toBe('unchanged');
  });

  it('uses npm ci, the LTS line without a version file, and follows script changes', () => {
    const dir = project({ 'package.json': PACKAGE({ scripts: { test: 'node --test' } }), 'package-lock.json': '{}' });
    configure(dir, '--write');
    const workflow = YAML.parse(readFileSync(join(dir, WORKFLOW), 'utf8'));
    const steps = workflow.jobs.checks.steps;
    expect(steps.map((step: { uses?: string }) => step.uses?.split('@')[0]).filter(Boolean)).toEqual(['actions/checkout', 'actions/setup-node']);
    expect(steps[1].with).toEqual({ 'node-version': 'lts/*', cache: 'npm' });
    expect(steps.slice(2).map((step: { run: string }) => step.run)).toEqual(['npm ci', 'npm run test']);

    writeFileSync(join(dir, 'package.json'), PACKAGE({ scripts: { test: 'node --test', lint: 'eslint .' } }));
    const run = configure(dir, '--write');
    expect(change(run.out)?.action).toBe('update');
    expect(readFileSync(join(dir, WORKFLOW), 'utf8')).toContain('npm run lint');
  });

  it('skips the npm init placeholder test, which always fails', () => {
    const placeholder = 'echo "Error: no test specified" && exit 1';
    const only = project({ 'package.json': PACKAGE({ scripts: { test: placeholder } }), 'package-lock.json': '{}' });
    const none = configure(only, '--write');
    expect(change(none.out)).toBeUndefined();
    expect(none.out.notes.join('\n')).toMatch(/placeholder/);

    const mixed = project({ 'package.json': PACKAGE({ scripts: { test: placeholder, 'type-check': 'tsc' } }), 'package-lock.json': '{}' });
    configure(mixed, '--write');
    const steps = YAML.parse(readFileSync(join(mixed, WORKFLOW), 'utf8')).jobs.checks.steps;
    expect(steps.slice(2).map((step: { run: string }) => step.run)).toEqual(['npm ci', 'npm run type-check']);
  });

  it('runs on push only to the default branch, never to the branch setup ran from', () => {
    const files = { 'package.json': PACKAGE({ scripts: { lint: 'x' } }), 'package-lock.json': '{}' };
    const work = project(files);
    git(work, 'symbolic-ref', '-d', 'refs/remotes/origin/HEAD');
    const run = configure(work, '--write');
    expect(YAML.parse(readFileSync(join(work, WORKFLOW), 'utf8')).on).toEqual({ pull_request: null });
    expect(run.out.notes.join('\n')).toMatch(/default branch is unknown/);

    const main = project(files);
    git(main, 'symbolic-ref', '-d', 'refs/remotes/origin/HEAD');
    git(main, 'checkout', '-q', '-b', 'main');
    configure(main, '--write');
    expect(readFileSync(join(main, WORKFLOW), 'utf8')).toContain("branches: ['main']");
  });

  it('does not add a second CI next to the person\'s workflows', () => {
    const dir = project({ 'package.json': PACKAGE({ scripts: { lint: 'x' } }), 'package-lock.json': '{}', '.github/workflows/ci.yml': 'on: push\n' });
    const run = configure(dir, '--write');
    expect(change(run.out)).toBeUndefined();
    expect(run.out.notes.join('\n')).toMatch(/ci\.yml/);
  });

  it('leaves a workflow the person owns alone', () => {
    const mine = 'name: checks\non: push\njobs: {}\n';
    const dir = project({ 'package.json': PACKAGE({ scripts: { test: 'x' } }), 'package-lock.json': '{}', [WORKFLOW]: mine });
    const run = configure(dir, '--write');
    expect(change(run.out)?.action).toBe('skip');
    expect(change(run.out)?.reason).toMatch(/void:managed/);
    expect(readFileSync(join(dir, WORKFLOW), 'utf8')).toBe(mine);
  });

  it('proposes nothing it cannot run reproducibly', () => {
    const cases: [Record<string, string>, string | null, RegExp][] = [
      [{ 'package.json': PACKAGE({ scripts: { test: 'x' } }), 'package-lock.json': '{}' }, 'git@gitlab.com:acme/harness.git', /GitHub/],
      [{ 'package.json': PACKAGE({ scripts: { test: 'x' } }), 'package-lock.json': '{}' }, null, /GitHub/],
      [{ 'package.json': PACKAGE({ scripts: { test: 'x' } }), 'package-lock.json': '{}' }, 'https://gitlab.com/github.com/x.git', /GitHub/],
      [{ 'package.json': PACKAGE({ scripts: { dev: 'vite' } }), 'package-lock.json': '{}' }, undefined as never, /no lint, typecheck, test or build script/],
      [{ 'package.json': PACKAGE({ scripts: { test: 'x' } }) }, undefined as never, /lockfile/],
      [{ 'package.json': PACKAGE({ scripts: { test: 'x' } }), 'pnpm-lock.yaml': '' }, undefined as never, /packageManager/],
      [{ 'package.json': PACKAGE({ scripts: { test: 'x' } }), 'yarn.lock': '' }, undefined as never, /yarn/],
    ];
    for (const [files, remote, reason] of cases) {
      const dir = project(files, remote === undefined ? 'https://github.com/acme/harness.git' : remote);
      const run = configure(dir, '--write');
      expect(run.status).toBe(0);
      expect(change(run.out)).toBeUndefined();
      expect(run.out.notes.join('\n')).toMatch(reason);
      expect(existsSync(join(dir, WORKFLOW))).toBe(false);
    }
  });

  it('accepts a project that already has a .github folder without a GitHub remote', () => {
    const dir = project({ 'package.json': PACKAGE({ scripts: { test: 'x' } }), 'package-lock.json': '{}', '.github/CODEOWNERS': '* @acme\n' }, null);
    expect(change(configure(dir).out)?.action).toBe('create');
  });
});
