#!/usr/bin/env node
// Window signals for a retrospective, computed from git history alone.
// Usage: node signals.mjs --since <date|ref> [--until <date|ref>] [--top <n>] [--exclude <regex>]...
// Prints one JSON object on stdout. Reads the repository in the current directory.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const RECORD = '\u001e';
const FIELD = '\u001f';
const TEST_PATH = /(^|\/)(test|tests|spec|__tests__)\/|\.(test|spec)\.[^/]+$/;
const CONVENTIONAL = /^([a-z]+)(\([^)]*\))?!?:/;

/** The conventional-commit type of a subject, `revert` for a git revert, `other` otherwise. */
export function commitType(subject) {
  if (subject.startsWith('Revert "')) return 'revert';
  return CONVENTIONAL.exec(subject)?.[1] ?? 'other';
}

export function isTestPath(path) {
  return TEST_PATH.test(path);
}

/** Parse `git log --no-renames --numstat --format=<RECORD>%H<FIELD>%s` output, dropping excluded paths. */
export function parseLog(text, exclude = []) {
  return text
    .split(RECORD)
    .filter((record) => record.trim() !== '')
    .map((record) => {
      const [header, ...rest] = record.split('\n');
      const [hash, subject] = header.split(FIELD);
      const files = rest
        .filter((line) => line.includes('\t'))
        .map((line) => {
          const [added, deleted, path] = line.split('\t');
          return { path, added: Number(added) || 0, deleted: Number(deleted) || 0 };
        })
        .filter((file) => !exclude.some((pattern) => pattern.test(file.path)));
      return { hash, subject, type: commitType(subject), files };
    });
}

function countBy(items) {
  const counts = new Map();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return counts;
}

/** Per path: the commits that touch it and the lines they change. */
function fileStats(commits) {
  const stats = new Map();
  for (const file of commits.flatMap((commit) => commit.files)) {
    const entry = stats.get(file.path) ?? { path: file.path, count: 0, lines: 0 };
    entry.count += 1;
    entry.lines += file.added + file.deleted;
    stats.set(file.path, entry);
  }
  return [...stats.values()];
}

function byCount(stats, top) {
  return stats
    .filter((entry) => entry.count >= 2)
    .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path))
    .slice(0, top);
}

function byLines(stats, top) {
  return stats
    .filter((entry) => entry.lines > 0)
    .sort((a, b) => b.lines - a.lines || a.path.localeCompare(b.path))
    .slice(0, top);
}

/** Window signals from parsed commits. Observations only: no score, no ranking of people. */
export function summarize(commits, top = 10) {
  const lines = { test: 0, production: 0 };
  for (const file of commits.flatMap((commit) => commit.files)) {
    lines[isTestPath(file.path) ? 'test' : 'production'] += file.added + file.deleted;
  }
  const fixes = commits.filter((commit) => commit.type === 'fix');
  return {
    commits: commits.length,
    types: Object.fromEntries(countBy(commits.map((commit) => commit.type))),
    hotspots: byCount(fileStats(commits), top),
    recurringFixFiles: byCount(fileStats(fixes), top),
    largest: byLines(fileStats(commits), top),
    changedLines: lines,
    testShare: lines.test + lines.production === 0 ? null : lines.test / (lines.test + lines.production),
    reverts: commits.filter((commit) => commit.type === 'revert').map(({ hash, subject }) => ({ hash, subject })),
  };
}

function option(args, name, fallback) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}

function options(args, name) {
  return args.flatMap((arg, index) => (arg === name && index + 1 < args.length ? [args[index + 1]] : []));
}

function main(args) {
  const since = option(args, '--since');
  if (since === undefined) {
    process.stderr.write('usage: signals.mjs --since <date|ref> [--until <date|ref>] [--top <n>] [--exclude <regex>]...\n');
    process.exit(2);
  }
  const until = option(args, '--until', 'now');
  const top = Number(option(args, '--top', '10'));
  const exclude = options(args, '--exclude').map((pattern) => new RegExp(pattern));
  const log = execFileSync(
    'git',
    ['log', '--no-merges', '--no-renames', '--numstat', `--since=${since}`, `--until=${until}`, `--format=${RECORD}%H${FIELD}%s`],
    { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
  );
  process.stdout.write(`${JSON.stringify({ window: { since, until }, ...summarize(parseLog(log, exclude), top) }, null, 2)}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv.slice(2));
