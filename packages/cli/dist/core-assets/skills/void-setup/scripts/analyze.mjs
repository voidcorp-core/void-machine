#!/usr/bin/env node
// Project analysis for void-setup: what the repository shows, which packs that
// evidence supports, and the exact pinned install command. Reads only; writes
// nothing. Runs from the installed skill folder with Node and no dependency.
// Usage: node <skill-directory>/scripts/analyze.mjs [--packs a,b] [--runtimes claude-code,codex]
// Prints one JSON object on stdout. Analyses the repository in the current directory.
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUNTIME_MARKERS = [['claude-code', '.claude'], ['codex', '.codex']];
const RUNTIMES = RUNTIME_MARKERS.map(([agent]) => agent);
const INSTRUCTIONS = ['AGENTS.md', 'CLAUDE.md'];
// A tag the installer pins; a branch name silently installs the default branch.
const RELEASE_TAG = /^v\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

/** Parse a project file, recording it as unreadable instead of failing the analysis. */
function readProjectJson(root, path, unreadable) {
  const absolute = join(root, path);
  if (!existsSync(absolute)) return null;
  try {
    const value = JSON.parse(readFileSync(absolute, 'utf8'));
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) return value;
  } catch {
    // Recorded below; the person decides what to do with a malformed file.
  }
  unreadable.push(path);
  return null;
}

const strings = (items) => (Array.isArray(items) ? items.filter((item) => typeof item === 'string') : null);

/** package.json `workspaces` first; pnpm-workspace.yaml `packages:` only when none are declared. */
function workspacePatterns(root, pkg) {
  const declared = strings(pkg?.workspaces) ?? strings(pkg?.workspaces?.packages);
  if (declared) return declared;
  const pnpm = join(root, 'pnpm-workspace.yaml');
  if (!existsSync(pnpm)) return [];
  let inPackages = false;
  return readFileSync(pnpm, 'utf8').split('\n').flatMap((line) => {
    if (/^packages:\s*$/.test(line)) {
      inPackages = true;
      return [];
    }
    if (/^[A-Za-z][^:]*:\s*$/.test(line)) inPackages = false;
    if (!inPackages) return [];
    const match = /^\s*-\s*['"]?([^'"\s]+)['"]?/.exec(line);
    return match ? [match[1]] : [];
  });
}

const inside = (root, path) => {
  const rel = relative(root, path);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

/** Expand `dir/*` one level and plain directories inside the root; other globs are left to the agent. */
function expandWorkspaces(root, patterns) {
  const found = new Set();
  for (const pattern of patterns) {
    const base = pattern.endsWith('/*') ? pattern.slice(0, -2) : pattern;
    if (!base || isAbsolute(base) || base.includes('*') || base.includes('\\')) continue;
    const directory = resolve(root, base);
    if (!inside(root, directory) || !existsSync(directory) || !statSync(directory).isDirectory()) continue;
    const candidates = pattern.endsWith('/*') ? readdirSync(directory).map((name) => join(directory, name)) : [directory];
    for (const candidate of candidates) {
      // existsSync follows links, so a dangling one is skipped before stat.
      if (!existsSync(candidate) || !statSync(candidate).isDirectory()) continue;
      if (!inside(root, realpathSync(candidate))) continue;
      const path = relative(root, candidate);
      // The root is always read as '.'; it is not a workspace of itself.
      if (path !== '' && existsSync(join(candidate, 'package.json'))) found.add(path);
    }
  }
  return [...found].sort();
}

const dependencyNames = (pkg) => Object.keys({
  ...pkg?.dependencies, ...pkg?.devDependencies, ...pkg?.peerDependencies,
});

/** Evidence read from the repository: dependencies, signal files, workspaces and harness state. */
export function readSignals(projectRoot, catalogue) {
  // Canonical root, so a workspace is compared with its real path (macOS /var is /private/var).
  const root = realpathSync(resolve(projectRoot));
  const unreadable = [];
  const pkg = readProjectJson(root, 'package.json', unreadable);
  const workspaces = expandWorkspaces(root, workspacePatterns(root, pkg));
  const dependencies = new Set(dependencyNames(pkg));
  for (const workspace of workspaces) {
    for (const name of dependencyNames(readProjectJson(root, `${workspace}/package.json`, unreadable))) {
      dependencies.add(name);
    }
  }
  const files = new Set();
  for (const { signals } of Object.values(catalogue.packs)) {
    for (const file of signals.rootFiles) if (existsSync(join(root, file))) files.add(file);
    for (const dir of ['.', ...workspaces]) {
      for (const file of signals.workspaceFiles) {
        const path = dir === '.' ? file : `${dir}/${file}`;
        if (existsSync(join(root, path))) files.add(path);
      }
    }
  }
  const locked = readProjectJson(root, 'skills-lock.json', unreadable)?.skills?.['void-setup'];
  return {
    dependencies: [...dependencies].sort(),
    workspaces,
    files: [...files].sort(),
    legacyHarness: existsSync(join(root, '.void')),
    runtimes: RUNTIME_MARKERS.filter(([, marker]) => existsSync(join(root, marker))).map(([agent]) => agent),
    instructions: INSTRUCTIONS.filter((file) => existsSync(join(root, file))),
    lockedSource: locked ? { source: locked.source, ref: locked.ref ?? null } : null,
    unreadable: unreadable.sort(),
  };
}

/** Packs the evidence supports, in catalogue order, each with the first signal that matched. */
export function proposePacks({ dependencies, files }, catalogue) {
  const proposals = [];
  for (const [pack, { signals }] of Object.entries(catalogue.packs)) {
    const named = [...signals.rootFiles, ...signals.workspaceFiles];
    const file = files.find((path) => named.some((name) => path === name || path.endsWith(`/${name}`)));
    const dependency = signals.dependencies
      .map((pattern) => dependencies.find((name) => new RegExp(pattern).test(name)))
      .find(Boolean);
    const because = dependency ?? file;
    if (because) proposals.push({ pack, because });
  }
  return proposals;
}

/** The exact install command: a release-tag source, the base and chosen packs, the chosen agents. */
export function installCommand({ catalogue, packs, source, runtimes }) {
  for (const pack of packs) {
    if (!(pack in catalogue.packs)) throw new Error(`unknown pack: ${pack}`);
  }
  if (!RELEASE_TAG.test(source?.ref ?? '')) throw new Error('source must be pinned to a release tag');
  if (runtimes.length === 0) throw new Error('choose at least one runtime');
  for (const runtime of runtimes) {
    if (!RUNTIMES.includes(runtime)) throw new Error(`unknown runtime: ${runtime}`);
  }
  const skills = [...new Set([...catalogue.base, ...packs.flatMap((pack) => catalogue.packs[pack].skills)])].sort();
  return ['npx', 'skills', 'add', `${source.source}@${source.ref}`, '-s', ...skills, '-a', ...runtimes, '-y'];
}

function option(name) {
  const index = process.argv.indexOf(name);
  if (index < 0) return null;
  const value = process.argv[index + 1];
  if (value === undefined || value.startsWith('--')) throw new Error(`${name} needs a comma-separated value`);
  return value.split(',').filter(Boolean);
}

function main() {
  const skillDir = dirname(dirname(fileURLToPath(import.meta.url)));
  const catalogue = JSON.parse(readFileSync(join(skillDir, 'packs.json'), 'utf8'));
  const signals = readSignals(process.cwd(), catalogue);
  const proposals = proposePacks(signals, catalogue);
  let packs = proposals.map((proposal) => proposal.pack);
  let runtimes = [...RUNTIMES];
  let command = null;
  let commandError = null;
  try {
    packs = option('--packs') ?? packs;
    runtimes = option('--runtimes') ?? runtimes;
    command = installCommand({ catalogue, packs, source: signals.lockedSource, runtimes });
  } catch (error) {
    commandError = error.message;
  }
  process.stdout.write(`${JSON.stringify({ signals, proposals, packs, runtimes, command, commandError }, null, 2)}\n`);
}

// Node resolves the main module to its real path, while argv[1] keeps the symlink
// the installer creates under .claude/skills; compare canonical paths.
const invoked = process.argv[1] && existsSync(process.argv[1]) ? realpathSync(process.argv[1]) : null;
if (invoked === fileURLToPath(import.meta.url)) main();
