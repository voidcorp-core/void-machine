#!/usr/bin/env node
// Project analysis for void-setup: what the repository shows, which packs that
// evidence supports, and the exact pinned install command. Reads only; writes
// nothing. Runs from the installed skill folder with Node and no dependency.
// Usage: node <skill-directory>/scripts/analyze.mjs [--packs a,b] [--runtimes claude-code,codex]
// Prints one JSON object on stdout. Analyses the repository in the current directory.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RUNTIME_MARKERS = [['claude-code', '.claude'], ['codex', '.codex']];
const INSTRUCTIONS = ['AGENTS.md', 'CLAUDE.md'];

function readJson(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

/** Workspace patterns from package.json `workspaces` or pnpm-workspace.yaml `packages`. */
function workspacePatterns(root, pkg) {
  const declared = Array.isArray(pkg?.workspaces) ? pkg.workspaces : pkg?.workspaces?.packages ?? [];
  const pnpm = join(root, 'pnpm-workspace.yaml');
  const listed = existsSync(pnpm)
    ? [...readFileSync(pnpm, 'utf8').matchAll(/^\s*-\s*['"]?([^'"\n#]+?)['"]?\s*$/gm)].map((match) => match[1])
    : [];
  return [...declared, ...listed];
}

/** Expand `dir/*` one level and plain directories; deeper globs are left to the agent. */
function expandWorkspaces(root, patterns) {
  const found = new Set();
  for (const pattern of patterns) {
    if (pattern.startsWith('!')) continue;
    const base = pattern.endsWith('/*') ? pattern.slice(0, -2) : pattern;
    if (base.includes('*')) continue;
    const candidates = pattern.endsWith('/*') && existsSync(join(root, base))
      ? readdirSync(join(root, base)).map((name) => `${base}/${name}`)
      : [base];
    for (const candidate of candidates) {
      if (existsSync(join(root, candidate, 'package.json'))) found.add(candidate);
    }
  }
  return [...found].sort();
}

const dependencyNames = (pkg) => Object.keys({
  ...pkg?.dependencies, ...pkg?.devDependencies, ...pkg?.peerDependencies,
});

/** Evidence read from the repository: dependencies, signal files, workspaces and harness state. */
export function readSignals(root, catalogue) {
  const pkg = readJson(join(root, 'package.json'));
  const workspaces = expandWorkspaces(root, workspacePatterns(root, pkg));
  const packageDirs = ['.', ...workspaces];
  const dependencies = new Set(dependencyNames(pkg));
  for (const workspace of workspaces) {
    for (const name of dependencyNames(readJson(join(root, workspace, 'package.json')))) dependencies.add(name);
  }
  const packSignals = Object.values(catalogue.packs).map((pack) => pack.signals);
  const files = new Set();
  for (const signals of packSignals) {
    for (const file of signals.rootFiles) if (existsSync(join(root, file))) files.add(file);
    for (const dir of packageDirs) {
      for (const file of signals.workspaceFiles) {
        const path = dir === '.' ? file : `${dir}/${file}`;
        if (existsSync(join(root, path))) files.add(path);
      }
    }
  }
  const lock = readJson(join(root, 'skills-lock.json'));
  const locked = lock?.skills?.['void-setup'];
  return {
    dependencies: [...dependencies].sort(),
    workspaces,
    files: [...files].sort(),
    legacyHarness: existsSync(join(root, '.void')),
    runtimes: RUNTIME_MARKERS.filter(([, marker]) => existsSync(join(root, marker))).map(([agent]) => agent),
    instructions: INSTRUCTIONS.filter((file) => existsSync(join(root, file))),
    lockedSource: locked ? { source: locked.source, ref: locked.ref ?? null } : null,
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

/** The exact install command: a tag-pinned source, the base and chosen packs, the chosen agents. */
export function installCommand({ catalogue, packs, source, runtimes }) {
  for (const pack of packs) {
    if (!(pack in catalogue.packs)) throw new Error(`unknown pack: ${pack}`);
  }
  if (!source?.ref) throw new Error('source must be pinned to a tag');
  const skills = [...new Set([...catalogue.base, ...packs.flatMap((pack) => catalogue.packs[pack].skills)])].sort();
  return ['npx', 'skills', 'add', `${source.source}@${source.ref}`, '-s', ...skills, '-a', ...runtimes, '-y'];
}

function option(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? null : process.argv[index + 1].split(',').filter(Boolean);
}

function main() {
  const catalogue = readJson(join(dirname(fileURLToPath(import.meta.url)), '..', 'packs.json'));
  const signals = readSignals(process.cwd(), catalogue);
  const proposals = proposePacks(signals, catalogue);
  const packs = option('--packs') ?? proposals.map((proposal) => proposal.pack);
  const runtimes = option('--runtimes') ?? ['claude-code', 'codex'];
  let command = null;
  let commandError = null;
  try {
    command = installCommand({ catalogue, packs, source: signals.lockedSource, runtimes });
  } catch (error) {
    commandError = error.message;
  }
  process.stdout.write(`${JSON.stringify({ signals, proposals, packs, runtimes, command, commandError }, null, 2)}\n`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
