#!/usr/bin/env node
// Project analysis for void-setup: what the repository shows and the exact pinned
// install command for the whole catalogue. Reads only; writes nothing. Runs from
// the installed skill folder with Node and no dependency.
// Usage: node <skill-directory>/scripts/analyze.mjs [--runtimes claude-code,codex]
// Prints one JSON object on stdout. Analyses the repository in the current directory.
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUNTIME_MARKERS = [['claude-code', '.claude'], ['codex', '.codex']];
const RUNTIMES = RUNTIME_MARKERS.map(([agent]) => agent);
const INSTRUCTIONS = ['AGENTS.md', 'CLAUDE.md'];
// A tag the installer pins; a branch name silently installs the default branch.
const RELEASE_TAG = /^v\d+\.\d+\.\d+$/;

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

/** Evidence read from the repository: earlier harness, runtimes, instructions and the lock. */
export function readSignals(projectRoot) {
  const root = realpathSync(resolve(projectRoot));
  const unreadable = [];
  const locked = readProjectJson(root, 'skills-lock.json', unreadable)?.skills?.['void-setup'];
  return {
    legacyHarness: existsSync(join(root, '.void')),
    runtimes: RUNTIME_MARKERS.filter(([, marker]) => existsSync(join(root, marker))).map(([agent]) => agent),
    instructions: INSTRUCTIONS.filter((file) => existsSync(join(root, file))),
    lockedSource: locked ? { source: locked.source, ref: locked.ref ?? null } : null,
    unreadable: unreadable.sort(),
  };
}

/** The exact install command: a release-tag source, the whole catalogue, the chosen agents. */
export function installCommand({ skills, source, runtimes }) {
  if (!RELEASE_TAG.test(source?.ref ?? '')) throw new Error('source must be pinned to a release tag');
  if (runtimes.length === 0) throw new Error('choose at least one runtime');
  for (const runtime of runtimes) {
    if (!RUNTIMES.includes(runtime)) throw new Error(`unknown runtime: ${runtime}`);
  }
  return ['npx', 'skills', 'add', `${source.source}@${source.ref}`, '-s', ...[...new Set(skills)].sort(), '-a', ...runtimes, '-y'];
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
  const skills = JSON.parse(readFileSync(join(skillDir, 'skills.json'), 'utf8'));
  const signals = readSignals(process.cwd());
  let runtimes = [...RUNTIMES];
  let command = null;
  let commandError = null;
  try {
    runtimes = option('--runtimes') ?? runtimes;
    command = installCommand({ skills, source: signals.lockedSource, runtimes });
  } catch (error) {
    commandError = error.message;
  }
  process.stdout.write(`${JSON.stringify({ signals, runtimes, command, commandError }, null, 2)}\n`);
}

// Node resolves the main module to its real path, while argv[1] keeps the symlink
// the installer creates under .claude/skills; compare canonical paths.
const invoked = process.argv[1] && existsSync(process.argv[1]) ? realpathSync(process.argv[1]) : null;
if (invoked === fileURLToPath(import.meta.url)) main();
