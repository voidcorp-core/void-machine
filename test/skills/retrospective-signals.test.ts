/**
 * The retrospective computes its window signals with a shipped script, so the
 * agent composes a report instead of rebuilding git-log parsing each time.
 * These tests hold the signal definitions the skill names.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- plain ESM script shipped inside the skill folder, without type declarations
import { commitType, isTestPath, parseLog, summarize } from '../../packages/core/src/skills/void-retrospective/scripts/signals.mjs';

const SCRIPT = fileURLToPath(
  new URL('../../packages/core/src/skills/void-retrospective/scripts/signals.mjs', import.meta.url),
);
const RECORD = '\u001e';
const FIELD = '\u001f';

function record(hash: string, subject: string, files: string[]): string {
  return `${RECORD}${hash}${FIELD}${subject}\n\n${files.join('\n')}\n`;
}

describe('retrospective signals', () => {
  it('reads the conventional-commit type, a git revert, or other', () => {
    expect(commitType('fix(cli): stop the crash')).toBe('fix');
    expect(commitType('refactor!: rename the port')).toBe('refactor');
    expect(commitType('Revert "feat: add export"')).toBe('revert');
    expect(commitType('Merge pull request #12')).toBe('other');
  });

  it('separates test paths from production paths', () => {
    expect(isTestPath('src/order/Order.test.ts')).toBe(true);
    expect(isTestPath('test/cli/doctor.ts')).toBe(true);
    expect(isTestPath('src/__tests__/a.ts')).toBe(true);
    expect(isTestPath('src/latest/Order.ts')).toBe(false);
    expect(isTestPath('src/contest.ts')).toBe(false);
  });

  it('counts hotspots and recurring-fix files only when a file repeats, with their changed lines', () => {
    const log = [
      record('a1', 'fix: one', ['3\t1\tsrc/pay.ts', '5\t0\tsrc/pay.test.ts']),
      record('b2', 'fix: two', ['2\t2\tsrc/pay.ts']),
      record('c3', 'feat: three', ['10\t0\tsrc/cart.ts', '1\t1\tsrc/pay.ts']),
      record('d4', 'Revert "feat: three"', ['0\t10\tsrc/cart.ts']),
      record('e5', 'docs: binary', ['-\t-\tdocs/diagram.png']),
    ].join('');
    const signals = summarize(parseLog(log));

    expect(signals.commits).toBe(5);
    expect(signals.types).toEqual({ fix: 2, feat: 1, revert: 1, docs: 1 });
    expect(signals.hotspots).toEqual([
      { path: 'src/pay.ts', count: 3, lines: 10 },
      { path: 'src/cart.ts', count: 2, lines: 20 },
    ]);
    expect(signals.recurringFixFiles).toEqual([{ path: 'src/pay.ts', count: 2, lines: 8 }]);
    expect(signals.largest).toEqual([
      { path: 'src/cart.ts', count: 2, lines: 20 },
      { path: 'src/pay.ts', count: 3, lines: 10 },
      { path: 'src/pay.test.ts', count: 1, lines: 5 },
    ]);
    expect(signals.changedLines).toEqual({ test: 5, production: 30 });
    expect(signals.testShare).toBeCloseTo(5 / 35);
    expect(signals.reverts).toEqual([{ hash: 'd4', subject: 'Revert "feat: three"' }]);
  });

  it('lists the files with the most changed lines, where generated files show up first', () => {
    const log = [
      record('a1', 'chore: rebuild', ['900\t800\tdist/bundle.mjs', '2\t1\tsrc/a.ts']),
      record('b2', 'feat: b', ['4\t0\tsrc/b.ts', '-\t-\tdocs/diagram.png']),
    ].join('');
    expect(summarize(parseLog(log), 2).largest).toEqual([
      { path: 'dist/bundle.mjs', count: 1, lines: 1700 },
      { path: 'src/b.ts', count: 1, lines: 4 },
    ]);
  });

  it('reports no test share for an empty window instead of dividing by zero', () => {
    expect(summarize([]).testShare).toBeNull();
  });
});

describe('retrospective signals script', () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });

  it('prints the window signals of the repository it runs in', () => {
    const root = mkdtempSync(join(tmpdir(), 'void-retro-'));
    roots.push(root);
    const git = (...args: string[]) =>
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], {
        cwd: root,
      });
    git('init', '--quiet');
    writeFileSync(join(root, 'a.ts'), 'export const a = 1;\n');
    git('add', '.');
    git('commit', '--quiet', '-m', 'feat: add a');

    const run = spawnSync(process.execPath, [SCRIPT, '--since', '1 year ago'], { cwd: root, encoding: 'utf8' });

    expect(run.status).toBe(0);
    const output = JSON.parse(run.stdout);
    expect(output.commits).toBe(1);
    expect(output.types).toEqual({ feat: 1 });
    expect(output.window.since).toBe('1 year ago');
  });

  it('drops generated paths matched by --exclude from every signal', () => {
    const root = mkdtempSync(join(tmpdir(), 'void-retro-'));
    roots.push(root);
    const git = (...args: string[]) =>
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], {
        cwd: root,
      });
    git('init', '--quiet');
    for (const subject of ['feat: one', 'fix: two']) {
      writeFileSync(join(root, 'bundle.generated.mjs'), `${subject}\n`.repeat(500));
      writeFileSync(join(root, 'a.ts'), `${subject}\n`);
      git('add', '.');
      git('commit', '--quiet', '-m', subject);
    }

    const run = spawnSync(process.execPath, [SCRIPT, '--since', '1 year ago', '--exclude', '\\.generated\\.'], {
      cwd: root,
      encoding: 'utf8',
    });

    expect(run.status).toBe(0);
    const output = JSON.parse(run.stdout);
    expect(output.hotspots).toEqual([{ path: 'a.ts', count: 2, lines: 3 }]);
    expect(output.largest).toEqual([{ path: 'a.ts', count: 2, lines: 3 }]);
    expect(output.changedLines.production).toBe(3);
  });

  it('refuses to run without a window', () => {
    const run = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' });
    expect(run.status).toBe(2);
    expect(run.stderr).toContain('--since');
  });
});
