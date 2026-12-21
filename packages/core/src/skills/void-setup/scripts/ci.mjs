// The CI workflow void-setup proposes on GitHub: the project's own lint, typecheck, test
// and build scripts, installed from its lockfile through its package manager, with
// pinned actions and read-only permissions. The whole file is managed until the person
// deletes its first line; setup then leaves it alone.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { packageManager } from './git.mjs';

export const WORKFLOW_FILE = '.github/workflows/checks.yml';
export const MANAGED = '# void:managed';

// Pinned to the commits this repository's own CI runs; a test holds them equal.
const CHECKOUT = 'actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6';
const PNPM = 'pnpm/action-setup@0977fd99725f1db4007ccb2928dbb4e90d06cc86 # v6';
const NODE = 'actions/setup-node@249970729cb0ef3589644e2896645e5dc5ba9c38 # v6';

const CHECKS = [['lint'], ['typecheck', 'type-check'], ['test'], ['build']];
const INSTALL = { npm: ['package-lock.json', 'npm ci'], pnpm: ['pnpm-lock.yaml', 'pnpm install --frozen-lockfile'] };
const VERSION_FILES = ['.node-version', '.nvmrc'];
const BRANCH = /^[A-Za-z0-9._/-]+$/;

function git(root, ...args) {
  const run = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return run.status === 0 ? run.stdout.trim() : null;
}

const GITHUB_REMOTE = /^(?:[a-z+]+:\/\/)?(?:[^@/]+@)?(?:ssh\.)?github\.com[:/]/i;
// npm init writes this test script; it always fails, so it is not a check.
const NPM_PLACEHOLDER = /no test specified.*exit 1/;

function onGitHub(root) {
  if (existsSync(join(root, '.github'))) return true;
  const remote = git(root, 'remote', 'get-url', 'origin');
  return remote !== null && GITHUB_REMOTE.test(remote);
}

/** The remote's default branch, or a checked-out branch that is clearly the default; never a work branch. */
function defaultBranch(root) {
  const remoteHead = git(root, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD')?.replace(/^origin\//, '');
  const current = git(root, 'branch', '--show-current');
  const usual = [git(root, 'config', '--get', 'init.defaultBranch'), 'main', 'master'];
  const branch = remoteHead || (current && usual.includes(current) ? current : null);
  return branch && BRANCH.test(branch) ? branch : null;
}

function otherWorkflows(root) {
  const folder = join(root, '.github', 'workflows');
  if (!existsSync(folder)) return [];
  return readdirSync(folder).filter((name) => /\.ya?ml$/.test(name) && `.github/workflows/${name}` !== WORKFLOW_FILE).sort();
}

/** The workflow text, or the reason no workflow is proposed. */
export function workflow(root, pkg, files, notes = []) {
  if (!onGitHub(root)) return { reason: 'The project is not on GitHub, so no CI workflow is proposed.' };
  if (!existsSync(join(root, WORKFLOW_FILE))) {
    const others = otherWorkflows(root);
    if (others.length > 0) return { reason: `GitHub workflows already exist (${others.join(', ')}); add the checks there.` };
  }
  const scripts = pkg && typeof pkg === 'object' && pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
  const usable = (name) => typeof scripts[name] === 'string' && !(name === 'test' && NPM_PLACEHOLDER.test(scripts[name]));
  if (typeof scripts.test === 'string' && !usable('test')) notes.push('The test script is the npm init placeholder, so CI does not run it.');
  const checks = CHECKS.map((names) => names.find(usable)).filter(Boolean);
  if (checks.length === 0) return { reason: 'There is no lint, typecheck, test or build script, so no CI workflow is proposed.' };
  const manager = packageManager(pkg, files);
  if (!INSTALL[manager]) return { reason: `setup does not write CI for ${manager} yet; add the workflow by hand.` };
  const [lockfile, install] = INSTALL[manager];
  if (!files.includes(lockfile)) return { reason: `There is no ${lockfile} lockfile, so CI cannot install reproducibly.` };
  const declared = typeof pkg.packageManager === 'string' && pkg.packageManager.startsWith('pnpm@');
  if (manager === 'pnpm' && !declared) return { reason: 'Declare pnpm in the packageManager field of package.json, so CI installs the same pnpm.' };

  const versionFile = VERSION_FILES.find((file) => files.includes(file));
  const branch = defaultBranch(root);
  if (!branch) notes.push('The default branch is unknown here, so CI runs on pull requests only; run `git remote set-head origin --auto`, then setup again.');
  const lines = [
    `${MANAGED}: void-setup writes this file from the project's scripts. Delete this line to own it; setup then leaves it alone.`,
    'name: checks',
    '',
    'on:',
    '  pull_request:',
    ...(branch ? ['  push:', `    branches: ['${branch}']`] : []),
    '',
    'permissions:',
    '  contents: read',
    '',
    'jobs:',
    '  checks:',
    '    runs-on: ubuntu-latest',
    '    timeout-minutes: 20',
    '    steps:',
    `      - uses: ${CHECKOUT}`,
    '        with:',
    '          persist-credentials: false',
    ...(manager === 'pnpm' ? [`      - uses: ${PNPM}`] : []),
    `      - uses: ${NODE}`,
    '        with:',
    versionFile ? `          node-version-file: ${versionFile}` : "          node-version: 'lts/*'",
    `          cache: ${manager}`,
    `      - run: ${install}`,
    ...checks.map((name) => `      - run: ${manager} run ${name}`),
  ];
  return { text: `${lines.join('\n')}\n` };
}
