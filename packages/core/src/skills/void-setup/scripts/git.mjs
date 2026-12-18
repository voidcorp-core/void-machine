// The Git pre-commit void-setup proposes: the project's own lint and typecheck scripts,
// run through its package manager from a versioned .githooks folder. Nothing is
// installed, and Git hooks another tool already runs are left to that tool.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

export const HOOKS_DIR = '.githooks';
export const HOOK_FILE = `${HOOKS_DIR}/pre-commit`;
export const SHELL_MARKERS = { begin: '# void:begin', end: '# void:end' };

const CHECKS = ['lint', 'typecheck', 'type-check'];
const LOCKFILES = [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lock', 'bun'], ['bun.lockb', 'bun'], ['package-lock.json', 'npm']];
const MANAGERS = [['.husky', 'husky'], ['lefthook.yml', 'lefthook'], ['lefthook.yaml', 'lefthook'], ['.lefthook.yml', 'lefthook'],
  ['.pre-commit-config.yaml', 'the pre-commit framework'], ['.simple-git-hooks.json', 'simple-git-hooks']];

function git(root, ...args) {
  const run = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return run.status === 0 ? run.stdout.trim() : null;
}

/** The project's package manager: its declared packageManager, else its lockfile, else npm. */
export function packageManager(pkg, files) {
  const declared = typeof pkg.packageManager === 'string' ? pkg.packageManager.split('@')[0] : null;
  if (['pnpm', 'yarn', 'bun', 'npm'].includes(declared)) return declared;
  return LOCKFILES.find(([file]) => files.includes(file))?.[1] ?? 'npm';
}

/** The managed block, or null when the project defines none of the checks. */
export function precommitBlock(pkg, files) {
  const scripts = pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
  const checks = CHECKS.filter((name) => typeof scripts[name] === 'string');
  if (checks.length === 0) return null;
  const manager = packageManager(pkg, files);
  return [SHELL_MARKERS.begin, "# Managed by void-setup: the project's own checks, before each commit.",
    ...checks.map((name) => `${manager} run ${name} || exit 1`), SHELL_MARKERS.end].join('\n');
}

/** Names the tool that already runs this repository's Git hooks, if any. */
export function existingManager(root) {
  const found = MANAGERS.find(([file]) => existsSync(join(root, file)));
  if (found) return `${found[1]} runs this repository's Git hooks; add the checks there`;
  const configured = git(root, 'config', '--get', 'core.hooksPath');
  if (configured && configured !== HOOKS_DIR) return `core.hooksPath already points to ${configured}; add the checks there`;
  if (!configured) {
    const hooks = git(root, 'rev-parse', '--git-path', 'hooks');
    const active = hooks && join(isAbsolute(hooks) ? hooks : join(root, hooks), 'pre-commit');
    if (active && existsSync(active)) return 'a pre-commit hook is already active in the repository hooks folder; add the checks there';
  }
  return null;
}

export function readPackage(root) {
  try {
    return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  } catch {
    return null;
  }
}

/** The core.hooksPath change: setting a local Git option, applied only with --write. */
export function hooksPathChange(root) {
  const path = 'git config core.hooksPath';
  if (git(root, 'config', '--get', 'core.hooksPath') === HOOKS_DIR) return { path, action: 'unchanged' };
  return {
    path,
    action: 'create',
    apply: () => {
      if (git(root, 'config', '--local', 'core.hooksPath', HOOKS_DIR) === null) throw new Error('git config core.hooksPath failed');
    },
  };
}
