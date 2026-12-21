// The Git pre-commit void-setup proposes: the project's own lint and typecheck scripts,
// run through its package manager from a versioned .githooks folder. Nothing is
// installed, and Git hooks another tool already runs are left to that tool.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

export const HOOKS_DIR = '.githooks';
export const HOOK_FILE = `${HOOKS_DIR}/pre-commit`;
export const SHELL_MARKERS = { begin: '# void:begin', end: '# void:end' };

const CHECKS = ['lint', 'typecheck', 'type-check'];
const LOCKFILES = [['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['bun.lock', 'bun'], ['bun.lockb', 'bun'], ['package-lock.json', 'npm']];
const MANAGERS = [['.husky', 'husky'], ['.pre-commit-config.yaml', 'the pre-commit framework'],
  ...['lefthook', '.lefthook'].flatMap((base) => ['yml', 'yaml', 'json', 'toml'].flatMap((ext) => [`${base}.${ext}`, `${base}-local.${ext}`]))
    .map((file) => [file, 'lefthook']),
  ...['.simple-git-hooks.json', '.simple-git-hooks.js', '.simple-git-hooks.cjs', 'simple-git-hooks.json', 'simple-git-hooks.js', 'simple-git-hooks.cjs']
    .map((file) => [file, 'simple-git-hooks'])];
const MANAGER_PACKAGES = ['husky', 'lefthook', 'simple-git-hooks', 'pre-commit', 'yorkie', 'ghooks'];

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
  const scripts = pkg && typeof pkg === 'object' && pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
  const checks = CHECKS.filter((name) => typeof scripts[name] === 'string');
  if (checks.length === 0) return null;
  const manager = packageManager(pkg, files);
  return [SHELL_MARKERS.begin, "# Managed by void-setup: the project's own checks, before each commit.",
    ...checks.map((name) => `${manager} run ${name} || exit 1`), SHELL_MARKERS.end].join('\n');
}

/**
 * Names what already runs this repository's Git hooks, if anything. Setting core.hooksPath
 * turns off every hook in the repository hooks folder, so any active one there counts.
 */
export function existingManager(root, pkg) {
  const found = MANAGERS.find(([file]) => existsSync(join(root, file)));
  if (found) return `${found[1]} runs this repository's Git hooks; add the checks there`;
  const record = (value) => (value !== null && typeof value === 'object' ? value : {});
  const declared = MANAGER_PACKAGES.find((name) => name in record(pkg?.devDependencies) || name in record(pkg?.dependencies)
    || name in record(pkg));
  if (declared) return `${declared} is declared in package.json and runs Git hooks; add the checks there`;
  const configured = git(root, 'config', '--get', 'core.hooksPath');
  if (configured && configured !== HOOKS_DIR) return `core.hooksPath already points to ${configured}; add the checks there`;
  if (!configured) {
    const hooks = git(root, 'rev-parse', '--git-path', 'hooks');
    if (hooks === null) return 'Git could not name the repository hooks folder, so setup cannot tell which hooks would stop';
    const folder = isAbsolute(hooks) ? hooks : join(root, hooks);
    const active = folder && existsSync(folder) ? readdirSync(folder).filter((name) => !name.endsWith('.sample')).sort() : [];
    if (active.length > 0) {
      return `hooks already active in the repository hooks folder (${active.join(', ')}) would stop running; add the checks there`;
    }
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

/** Keeps an earlier managed block harmless once the project no longer defines a check. */
export const EMPTY_BLOCK = [SHELL_MARKERS.begin, '# Managed by void-setup: the project defines no lint or typecheck script.', SHELL_MARKERS.end].join('\n');

/** The core.hooksPath change: a local Git option, applied only with --write and after the hook is written. */
export function hooksPathChange(root) {
  const path = 'git config core.hooksPath';
  if (git(root, 'config', '--get', 'core.hooksPath') === HOOKS_DIR) return { path, action: 'unchanged' };
  return {
    path,
    action: 'create',
    requires: HOOK_FILE,
    apply: () => {
      if (git(root, 'config', '--local', 'core.hooksPath', HOOKS_DIR) === null) throw new Error('git config core.hooksPath failed');
    },
  };
}
