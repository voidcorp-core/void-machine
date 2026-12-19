/**
 * void-setup writes the instructions, the project doctrine and the two agent hooks
 * after the person agrees. It runs inside the consumer project from the installed
 * skill folder. A second run completes without overwriting: the person's text and
 * settings win, and only the harness's own block and hook entries are refreshed.
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- plain ESM script shipped inside the skill folder, without type declarations
import { mergeBlock, mergeHooks } from '../../packages/core/src/skills/void-setup/scripts/configure.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SKILLS = join(ROOT, 'packages/core/src/skills');
const SCRIPT = join(SKILLS, 'void-setup/scripts/configure.mjs');
const GUARD = JSON.parse(readFileSync(join(SKILLS, 'void-security/scripts/guard-hooks.json'), 'utf8'));
const VERSION = JSON.parse(readFileSync(join(SKILLS, 'void-setup/scripts/version-hooks.json'), 'utf8'));
const guardCommand = (runtime: 'claude' | 'codex') => GUARD[runtime].PreToolUse[0].hooks[0].command;
const versionCommand = (runtime: 'claude' | 'codex') => VERSION[runtime].SessionStart[0].hooks[0].command;

const projects: string[] = [];
function project(files: Record<string, string> = {}, installed = ['void-security', 'void-setup']): string {
  const dir = mkdtempSync(join(tmpdir(), 'setup-configure-'));
  projects.push(dir);
  git(dir, 'init', '-q');
  const scripts: Record<string, string> = { 'void-security': 'guard.mjs', 'void-setup': 'version-check.mjs' };
  for (const skill of installed) files[`.agents/skills/${skill}/scripts/${scripts[skill]}`] ??= '';
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}
afterEach(() => { for (const dir of projects.splice(0)) rmSync(dir, { recursive: true }); });

// The runner's own Git configuration (a global hooksPath, a template folder with hooks,
// commit signing) must not decide these results.
const GLOBAL = join(mkdtempSync(join(tmpdir(), 'setup-gitconfig-')), 'config');
writeFileSync(GLOBAL, '');
const { GIT_DIR, GIT_WORK_TREE, GIT_TEMPLATE_DIR, GIT_INDEX_FILE, ...inherited } = process.env;
const ENV = { ...inherited, GIT_CONFIG_GLOBAL: GLOBAL, GIT_CONFIG_NOSYSTEM: '1' };
function git(dir: string, ...args: string[]) {
  return spawnSync('git', args, { cwd: dir, encoding: 'utf8', env: ENV });
}
const hooksPath = (dir: string) => git(dir, 'config', '--local', '--get', 'core.hooksPath').stdout.trim();

function configure(dir: string, ...args: string[]) {
  const run = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: 'utf8', env: ENV });
  return { status: run.status, stderr: run.stderr, out: run.stdout ? JSON.parse(run.stdout) : null };
}
const actions = (out: { changes: { path: string; action: string }[] }) =>
  Object.fromEntries(out.changes.map((change) => [change.path, change.action]));
const read = (dir: string, path: string) => readFileSync(join(dir, path), 'utf8');
const json = (dir: string, path: string) => JSON.parse(read(dir, path));

describe('void-setup configure', () => {
  it('previews every write without touching the project', () => {
    const dir = project();
    const run = configure(dir);
    expect(run.status).toBe(0);
    expect(run.out.write).toBe(false);
    expect(actions(run.out)).toEqual({
      'AGENTS.md': 'create',
      'CLAUDE.md': 'create',
      'PROJECT-DOCTRINE.md': 'create',
      '.claude/settings.json': 'create',
      '.codex/hooks.json': 'create',
    });
    for (const path of ['AGENTS.md', 'CLAUDE.md', 'PROJECT-DOCTRINE.md', '.claude', '.codex']) {
      expect(existsSync(join(dir, path))).toBe(false);
    }
  });

  it('writes the instructions, the doctrine and both hooks, then completes without change', () => {
    const dir = project();
    expect(configure(dir, '--write').status).toBe(0);

    expect(read(dir, 'AGENTS.md')).toMatch(/^<!-- void:begin -->\n[\s\S]*PROJECT-DOCTRINE\.md[\s\S]*\n<!-- void:end -->\n$/);
    expect(read(dir, 'CLAUDE.md')).toBe('<!-- void:begin -->\n@AGENTS.md\n@PROJECT-DOCTRINE.md\n<!-- void:end -->\n');
    expect(read(dir, 'PROJECT-DOCTRINE.md')).toContain('void-learn');
    expect(Buffer.byteLength(read(dir, 'AGENTS.md'))).toBeLessThan(1536);

    const claude = json(dir, '.claude/settings.json').hooks;
    expect(claude.PreToolUse).toEqual(GUARD.claude.PreToolUse);
    expect(claude.SessionStart).toEqual(VERSION.claude.SessionStart);
    const codex = json(dir, '.codex/hooks.json').hooks;
    expect(codex.PreToolUse).toEqual(GUARD.codex.PreToolUse);
    expect(codex.SessionStart).toEqual(VERSION.codex.SessionStart);

    const before = ['AGENTS.md', 'CLAUDE.md', 'PROJECT-DOCTRINE.md', '.claude/settings.json', '.codex/hooks.json']
      .map((path) => read(dir, path));
    const again = configure(dir, '--write');
    expect(new Set(Object.values(actions(again.out)))).toEqual(new Set(['unchanged']));
    expect(['AGENTS.md', 'CLAUDE.md', 'PROJECT-DOCTRINE.md', '.claude/settings.json', '.codex/hooks.json']
      .map((path) => read(dir, path))).toEqual(before);
  });

  it('keeps the person\'s instructions and refreshes only its own block', () => {
    const mine = '# My project\n\nAlways run the seed first.\n';
    const dir = project({ 'AGENTS.md': mine, 'PROJECT-DOCTRINE.md': '# Mine\n\n- Never deploy on Friday.\n' });
    configure(dir, '--write');
    const written = read(dir, 'AGENTS.md');
    expect(written.startsWith(`${mine}\n<!-- void:begin -->\n`)).toBe(true);
    expect(read(dir, 'PROJECT-DOCTRINE.md')).toBe('# Mine\n\n- Never deploy on Friday.\n');

    writeFileSync(join(dir, 'AGENTS.md'), written.replace('<!-- void:end -->', 'stale line\n<!-- void:end -->') + 'Added after.\n');
    const run = configure(dir, '--write');
    expect(actions(run.out)['AGENTS.md']).toBe('update');
    expect(read(dir, 'AGENTS.md')).toBe(`${written}Added after.\n`);
  });

  it('skips an instructions file whose block markers are unbalanced or that is a link', () => {
    const broken = '# Mine\n<!-- void:begin -->\nhalf a block\n';
    const dir = project({ 'AGENTS.md': broken });
    symlinkSync('AGENTS.md', join(dir, 'CLAUDE.md'));
    const run = configure(dir, '--write');
    expect(run.status).toBe(0);
    const skipped = Object.fromEntries(run.out.changes.map((change: { path: string; reason?: string }) => [change.path, change.reason]));
    expect(actions(run.out)['AGENTS.md']).toBe('skip');
    expect(skipped['AGENTS.md']).toMatch(/markers/);
    expect(actions(run.out)['CLAUDE.md']).toBe('skip');
    expect(skipped['CLAUDE.md']).toMatch(/link/);
    expect(read(dir, 'AGENTS.md')).toBe(broken);
    expect(lstatSync(join(dir, 'CLAUDE.md')).isSymbolicLink()).toBe(true);
  });

  it('never writes through a link, even a dangling one or a linked folder', () => {
    const outside = mkdtempSync(join(tmpdir(), 'setup-outside-'));
    projects.push(outside);
    const dir = project();
    symlinkSync(join(outside, 'doctrine.md'), join(dir, 'PROJECT-DOCTRINE.md'));
    symlinkSync(outside, join(dir, '.claude'));
    const run = configure(dir, '--write');
    expect(run.status).toBe(0);
    expect(actions(run.out)['PROJECT-DOCTRINE.md']).toBe('skip');
    expect(actions(run.out)['.claude/settings.json']).toBe('skip');
    expect(existsSync(join(outside, 'doctrine.md'))).toBe(false);
    expect(existsSync(join(outside, 'settings.json'))).toBe(false);
  });

  it('keeps CRLF line endings and the person\'s trailing text', () => {
    const dir = project({ 'AGENTS.md': '# Mine\r\n\r\n' });
    configure(dir, '--write', '--runtimes', 'codex');
    const written = read(dir, 'AGENTS.md');
    expect(written.startsWith('# Mine\r\n\r\n<!-- void:begin -->\r\n')).toBe(true);
    expect(written.replace(/\r\n/g, '')).not.toContain('\n');
    expect(actions(configure(dir, '--write', '--runtimes', 'codex').out)['AGENTS.md']).toBe('unchanged');
  });

  it('merges hooks into existing settings, keeps the person\'s entries and replaces a stale harness entry', () => {
    const stale = guardCommand('claude').replace('process.cwd()', 'process.cwd() ');
    const settings = {
      permissions: { allow: ['Bash(pnpm test)'] },
      hooks: {
        PreToolUse: [
          { matcher: 'Bash', hooks: [{ type: 'command', command: 'echo mine' }] },
          { matcher: 'Read', hooks: [{ type: 'command', command: stale }] },
        ],
      },
    };
    const dir = project({ '.claude/settings.json': JSON.stringify(settings) });
    expect(configure(dir, '--write', '--runtimes', 'claude-code').status).toBe(0);
    const written = json(dir, '.claude/settings.json');
    expect(written.permissions).toEqual(settings.permissions);
    expect(written.hooks.PreToolUse).toEqual([settings.hooks.PreToolUse[0], ...GUARD.claude.PreToolUse]);
    expect(JSON.stringify(written)).not.toContain(JSON.stringify(stale).slice(1, -1));
    expect(written.hooks.SessionStart).toEqual(VERSION.claude.SessionStart);
  });

  it('leaves settings whose hooks it cannot merge without loss untouched', () => {
    for (const hooks of [{ PreToolUse: { matcher: 'Bash' } }, { PreToolUse: [null] }, { SessionStart: [{ matcher: 'x', hooks: 'echo' }] }]) {
      const content = JSON.stringify({ hooks });
      const dir = project({ '.claude/settings.json': content });
      const run = configure(dir, '--write', '--runtimes', 'claude-code');
      expect(run.status).toBe(0);
      expect(actions(run.out)['.claude/settings.json']).toBe('skip');
      expect(read(dir, '.claude/settings.json')).toBe(content);
    }
  });

  it('treats reordered keys as the same entry', () => {
    const dir = project();
    configure(dir, '--write', '--runtimes', 'claude-code');
    const settings = json(dir, '.claude/settings.json');
    const reorder = (group: { matcher: string; hooks: { type: string; command: string }[] }) =>
      ({ hooks: group.hooks.map(({ command, type }) => ({ command, type })), matcher: group.matcher });
    const reordered = { hooks: { SessionStart: settings.hooks.SessionStart.map(reorder), PreToolUse: settings.hooks.PreToolUse.map(reorder) } };
    writeFileSync(join(dir, '.claude/settings.json'), JSON.stringify(reordered));
    expect(actions(configure(dir, '--write', '--runtimes', 'claude-code').out)['.claude/settings.json']).toBe('unchanged');
  });

  it('leaves a settings file that is not valid JSON untouched', () => {
    const dir = project({ '.claude/settings.json': '{ "hooks": ' });
    const run = configure(dir, '--write', '--runtimes', 'claude-code');
    expect(run.status).toBe(0);
    expect(actions(run.out)['.claude/settings.json']).toBe('skip');
    expect(read(dir, '.claude/settings.json')).toBe('{ "hooks": ');
  });

  it('never wires the fail-closed guard when its script is not installed', () => {
    const dir = project({}, ['void-setup']);
    const run = configure(dir, '--write', '--runtimes', 'claude-code');
    expect(run.status).toBe(0);
    const settings = json(dir, '.claude/settings.json');
    expect(settings.hooks.PreToolUse).toBeUndefined();
    expect(settings.hooks.SessionStart).toEqual(VERSION.claude.SessionStart);
    expect(run.out.notes.join('\n')).toMatch(/void-security is not installed[\s\S]*refuses every call/);

    const none = project({}, []);
    const bare = configure(none, '--write', '--runtimes', 'claude-code');
    expect(actions(bare.out)['.claude/settings.json']).toBe('skip');
    expect(existsSync(join(none, '.claude'))).toBe(false);
  });

  it('writes only what the chosen runtimes read', () => {
    const dir = project();
    const run = configure(dir, '--write', '--runtimes', 'codex');
    expect(Object.keys(actions(run.out)).sort()).toEqual(['.codex/hooks.json', 'AGENTS.md', 'PROJECT-DOCTRINE.md']);
    expect(existsSync(join(dir, 'CLAUDE.md'))).toBe(false);
    expect(existsSync(join(dir, '.claude'))).toBe(false);
    expect(run.out.notes.join('\n')).toMatch(/\/hooks/);
  });

  it('refuses a project an earlier harness still owns, and a wrong runtime', () => {
    const legacy = project({ '.void/config.json': '{}' });
    const run = configure(legacy, '--write');
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/earlier harness/);
    expect(existsSync(join(legacy, 'AGENTS.md'))).toBe(false);

    const outsideRepository = mkdtempSync(join(tmpdir(), 'setup-no-git-'));
    projects.push(outsideRepository);
    const stray = configure(outsideRepository, '--write');
    expect(stray.status).toBe(1);
    expect(stray.stderr).toMatch(/repository root/);
    expect(existsSync(join(outsideRepository, 'AGENTS.md'))).toBe(false);

    const dir = project();
    expect(configure(dir, '--runtimes', 'cursor').stderr).toMatch(/unknown runtime: cursor/);
    expect(configure(dir, '--runtimes').stderr).toMatch(/--runtimes needs a comma-separated value/);
  });
});

const PACKAGE = (scripts: Record<string, string>) => JSON.stringify({ name: 'demo', private: true, scripts });
const HOOK = '.githooks/pre-commit';
const HOOKS_PATH = 'git config core.hooksPath';

describe('void-setup Git pre-commit', () => {
  it('runs the project\'s own lint and typecheck through its package manager, then completes without change', () => {
    const dir = project({ 'package.json': PACKAGE({ lint: 'biome check', typecheck: 'tsc', test: 'vitest' }), 'pnpm-lock.yaml': '' });
    const preview = configure(dir, '--runtimes', 'codex');
    expect(actions(preview.out)[HOOK]).toBe('create');
    expect(actions(preview.out)[HOOKS_PATH]).toBe('create');
    expect(existsSync(join(dir, HOOK))).toBe(false);
    expect(hooksPath(dir)).toBe('');

    expect(configure(dir, '--write', '--runtimes', 'codex').status).toBe(0);
    expect(read(dir, HOOK)).toBe('#!/bin/sh\n# void:begin\n# Managed by void-setup: the project\'s own checks, before each commit.\n'
      + 'pnpm run lint || exit 1\npnpm run typecheck || exit 1\n# void:end\n');
    expect(statSync(join(dir, HOOK)).mode & 0o111).not.toBe(0);
    expect(hooksPath(dir)).toBe('.githooks');

    const again = configure(dir, '--write', '--runtimes', 'codex');
    expect(actions(again.out)[HOOK]).toBe('unchanged');
    expect(actions(again.out)[HOOKS_PATH]).toBe('unchanged');
    expect(again.out.notes.join('\n')).toMatch(/each clone/);
  });

  it('blocks a commit when a check fails and lets it through when the checks pass', () => {
    const dir = project({ 'package.json': PACKAGE({ lint: 'node -e "process.exit(Number(process.env.LINT_EXIT))"' }), 'package-lock.json': '{}' });
    configure(dir, '--write', '--runtimes', 'codex');
    git(dir, 'add', '-A');
    const env = (code: string) => ({ ...ENV, LINT_EXIT: code, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' });
    const refused = spawnSync('git', ['commit', '-q', '-m', 'first'], { cwd: dir, encoding: 'utf8', env: env('1') });
    expect(refused.status).not.toBe(0);
    const accepted = spawnSync('git', ['commit', '-q', '-m', 'first'], { cwd: dir, encoding: 'utf8', env: env('0') });
    expect(accepted.status).toBe(0);
  });

  it('keeps the person\'s own pre-commit lines and refreshes the checks when the scripts change', () => {
    const dir = project({ 'package.json': PACKAGE({ lint: 'eslint .' }), 'yarn.lock': '', [HOOK]: '#!/bin/sh\nmake fmt-check || exit 1\n' });
    configure(dir, '--write', '--runtimes', 'codex');
    expect(read(dir, HOOK).startsWith('#!/bin/sh\nmake fmt-check || exit 1\n\n# void:begin\n')).toBe(true);
    expect(read(dir, HOOK)).toContain('yarn run lint || exit 1\n');

    writeFileSync(join(dir, 'package.json'), PACKAGE({ lint: 'eslint .', 'type-check': 'tsc' }));
    const run = configure(dir, '--write', '--runtimes', 'codex');
    expect(actions(run.out)[HOOK]).toBe('update');
    expect(read(dir, HOOK)).toContain('yarn run lint || exit 1\nyarn run type-check || exit 1\n');
    expect(read(dir, HOOK).startsWith('#!/bin/sh\nmake fmt-check || exit 1\n')).toBe(true);
  });

  it('leaves Git hooks alone when another tool already runs them', () => {
    const cases: [Record<string, string>, string | null, RegExp][] = [
      [{ '.husky/pre-commit': 'pnpm lint\n' }, null, /husky/],
      [{ 'lefthook.yml': 'pre-commit: {}\n' }, null, /lefthook/],
      [{ '.pre-commit-config.yaml': 'repos: []\n' }, null, /pre-commit/],
      [{}, '.config/hooks', /core\.hooksPath/],
    ];
    for (const [files, existingPath, reason] of cases) {
      const dir = project({ 'package.json': PACKAGE({ lint: 'x' }), ...files });
      if (existingPath) git(dir, 'config', 'core.hooksPath', existingPath);
      const run = configure(dir, '--write', '--runtimes', 'codex');
      expect(run.status).toBe(0);
      expect(actions(run.out)[HOOK]).toBe('skip');
      expect(run.out.changes.find((change: { path: string }) => change.path === HOOK).reason).toMatch(reason);
      expect(actions(run.out)[HOOKS_PATH]).toBeUndefined();
      expect(existsSync(join(dir, HOOK))).toBe(false);
      expect(hooksPath(dir)).toBe(existingPath ?? '');
    }
  });

  it('keeps every hook already active in the repository\'s own hooks folder, not only pre-commit', () => {
    for (const name of ['pre-commit', 'pre-push', 'commit-msg']) {
      const dir = project({ 'package.json': PACKAGE({ lint: 'x' }) });
      writeFileSync(join(dir, `.git/hooks/${name}`), '#!/bin/sh\nexit 0\n');
      const run = configure(dir, '--write', '--runtimes', 'codex');
      expect(actions(run.out)[HOOK]).toBe('skip');
      expect(run.out.changes.find((change: { path: string }) => change.path === HOOK).reason).toContain(name);
      expect(hooksPath(dir)).toBe('');
      expect(existsSync(join(dir, HOOK))).toBe(false);
    }
  });

  it('defers to a hook manager declared in package.json or a global core.hooksPath', () => {
    const declared = project({ 'package.json': JSON.stringify({ scripts: { lint: 'x' }, devDependencies: { husky: '9.0.0' } }) });
    expect(actions(configure(declared, '--write', '--runtimes', 'codex').out)[HOOK]).toBe('skip');
    const scalar = project({ 'package.json': JSON.stringify({ scripts: { lint: 'x' }, devDependencies: '', dependencies: 3 }) });
    expect(actions(configure(scalar, '--write', '--runtimes', 'codex').out)[HOOK]).toBe('create');

    const dir = project({ 'package.json': PACKAGE({ lint: 'x' }) });
    writeFileSync(GLOBAL, '[core]\n\thooksPath = ~/.git-hooks\n');
    try {
      const run = configure(dir, '--write', '--runtimes', 'codex');
      expect(actions(run.out)[HOOK]).toBe('skip');
      expect(git(dir, 'config', '--local', '--get', 'core.hooksPath').stdout).toBe('');
    } finally {
      writeFileSync(GLOBAL, '');
    }
  });

  it('empties its block when the project drops its checks, so commits are not blocked', () => {
    const dir = project({ 'package.json': PACKAGE({ lint: 'x' }) });
    configure(dir, '--write', '--runtimes', 'codex');
    writeFileSync(join(dir, 'package.json'), PACKAGE({ test: 'vitest' }));
    const run = configure(dir, '--write', '--runtimes', 'codex');
    expect(actions(run.out)[HOOK]).toBe('update');
    expect(run.out.notes.join('\n')).toMatch(/block runs nothing/);
    expect(read(dir, HOOK)).not.toContain(' run ');
    expect(read(dir, HOOK)).toContain('# void:begin');
    expect(actions(configure(dir, '--write', '--runtimes', 'codex').out)[HOOK]).toBe('unchanged');
  });

  it('restores the executable bit of an unchanged hook', () => {
    const dir = project({ 'package.json': PACKAGE({ lint: 'x' }) });
    configure(dir, '--write', '--runtimes', 'codex');
    chmodSync(join(dir, HOOK), 0o644);
    const run = configure(dir, '--write', '--runtimes', 'codex');
    expect(actions(run.out)[HOOK]).toBe('update');
    expect(statSync(join(dir, HOOK)).mode & 0o111).not.toBe(0);
  });

  it('checks the shared hooks folder from a linked worktree', () => {
    const dir = project({ 'package.json': PACKAGE({ lint: 'x' }) });
    git(dir, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'base');
    writeFileSync(join(dir, '.git/hooks/pre-push'), '#!/bin/sh\nexit 0\n');
    const linked = mkdtempSync(join(tmpdir(), 'setup-linked-'));
    projects.push(linked);
    git(dir, 'worktree', 'add', '-q', join(linked, 'tree'));
    const tree = join(linked, 'tree');
    writeFileSync(join(tree, 'package.json'), PACKAGE({ lint: 'x' }));
    const run = configure(tree, '--write', '--runtimes', 'codex');
    expect(actions(run.out)[HOOK]).toBe('skip');
    expect(hooksPath(tree)).toBe('');
  });

  // A directory without write permission stops a regular user, not root.
  it.skipIf(process.getuid?.() === 0)('does not point Git at a hooks folder whose hook could not be written', () => {
    const dir = project({ 'package.json': PACKAGE({ lint: 'x' }) });
    mkdirSync(join(dir, '.githooks'));
    chmodSync(join(dir, '.githooks'), 0o555);
    try {
      const run = configure(dir, '--write', '--runtimes', 'codex');
      expect(run.status).toBe(1);
      expect(actions(run.out)[HOOK]).toBe('failed');
      expect(actions(run.out)[HOOKS_PATH]).toBe('skip');
      expect(hooksPath(dir)).toBe('');
    } finally {
      chmodSync(join(dir, '.githooks'), 0o755);
    }
  });

  it('adds nothing when the project has no check to run', () => {
    for (const files of [{}, { 'package.json': PACKAGE({ test: 'vitest', build: 'tsc' }) }, { 'package.json': '{ broken' }]) {
      const dir = project(files);
      const run = configure(dir, '--write', '--runtimes', 'codex');
      expect(run.status).toBe(0);
      expect(actions(run.out)[HOOK]).toBeUndefined();
      expect(run.out.notes.join('\n')).toMatch(/no lint or typecheck script/);
      expect(hooksPath(dir)).toBe('');
    }
  });
});

describe('void-setup merge rules', () => {
  const block = '<!-- void:begin -->\nB\n<!-- void:end -->';

  it('creates, appends, refreshes and refuses blocks', () => {
    expect(mergeBlock(null, block)).toEqual({ text: `${block}\n` });
    expect(mergeBlock('mine', block)).toEqual({ text: `mine\n\n${block}\n` });
    expect(mergeBlock('', block)).toEqual({ text: `${block}\n` });
    expect(mergeBlock(`a\n${block.replace('B', 'old')}\nz\n`, block)).toEqual({ text: `a\n${block}\nz\n` });
    expect(mergeBlock(`${block}\n${block}\n`, block).error).toMatch(/markers/);
    expect(mergeBlock('<!-- void:end -->\n<!-- void:begin -->\n', block).error).toMatch(/markers/);
  });

  it('keeps an identical harness entry in place', () => {
    const declared = { PreToolUse: [{ matcher: 'Read', hooks: [{ type: 'command', command: guardCommand('codex') }] }] };
    const mine = { matcher: 'Bash', hooks: [{ type: 'command', command: 'echo mine' }] };
    const config = { hooks: { PreToolUse: [declared.PreToolUse[0], mine] } };
    expect(mergeHooks(config, declared)).toEqual(config);
  });

  it('identifies its entries by the skill script, not by the matcher', () => {
    const declared = { SessionStart: [{ matcher: 'startup', hooks: [{ type: 'command', command: versionCommand('codex') }] }] };
    const old = { matcher: 'startup|resume', hooks: [{ type: 'command', command: versionCommand('codex') }, { type: 'command', command: 'echo kept' }] };
    expect(mergeHooks({ hooks: { SessionStart: [old] } }, declared)).toEqual({
      hooks: { SessionStart: [{ matcher: 'startup|resume', hooks: [{ type: 'command', command: 'echo kept' }] }, ...declared.SessionStart] },
    });
  });
});
