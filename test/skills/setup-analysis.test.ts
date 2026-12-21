/**
 * void-setup analyses a project before proposing an installation. The analysis
 * runs inside the consumer project, from the installed skill folder, so the
 * catalogue travels with the skill as data. There is no pack choice: every
 * project receives the whole catalogue. These tests hold the signals, the exact
 * command, and keep the catalogue equal to the core skills.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- plain ESM script shipped inside the skill folder, without type declarations
import { installCommand, readSignals } from '../../packages/core/src/skills/void-setup/scripts/analyze.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const CATALOGUE: string[] = JSON.parse(readFileSync(join(ROOT, 'packages/core/src/skills/void-setup/skills.json'), 'utf8'));
/**
 * Skill directories: a dot entry such as `.gitkeep` is not a skill and must never reach `-s`.
 * Every other entry must hold a SKILL.md, so a skill that lost its file fails here.
 */
function skillDirs(dir: string): string[] {
  const names = readdirSync(join(ROOT, dir)).filter((name) => !name.startsWith('.')).sort();
  for (const name of names) expect(existsSync(join(ROOT, dir, name, 'SKILL.md')), `${dir}/${name}/SKILL.md`).toBe(true);
  return names;
}

const projects: string[] = [];
function project(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'setup-analysis-'));
  projects.push(dir);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}
afterEach(() => { for (const dir of projects.splice(0)) rmSync(dir, { recursive: true }); });

describe('void-setup catalogue', () => {
  it('lists every core skill, the whole catalogue every project receives', () => {
    expect(CATALOGUE).toEqual(skillDirs('packages/core/src/skills'));
  });
});

describe('void-setup signals', () => {
  it('reads the installed harness state, runtimes, instructions and the locked source', () => {
    const dir = project({
      '.void/config.json': '{}',
      'AGENTS.md': '# agents',
      '.claude/settings.json': '{}',
      'skills-lock.json': JSON.stringify({ version: 2, skills: { 'void-setup': { source: 'acme/harness', ref: 'v9.0.0' } } }),
    });
    const signals = readSignals(dir);
    expect(signals.legacyHarness).toBe(true);
    expect(signals.runtimes).toEqual(['claude-code']);
    expect(signals.instructions).toEqual(['AGENTS.md']);
    expect(signals.lockedSource).toEqual({ source: 'acme/harness', ref: 'v9.0.0' });
  });

  it('lists an unreadable lock instead of failing', () => {
    const signals = readSignals(project({ 'skills-lock.json': '[' }));
    expect(signals.unreadable).toEqual(['skills-lock.json']);
    expect(signals.lockedSource).toBeNull();
  });

  it('reports an empty project without inventing signals', () => {
    expect(readSignals(project({}))).toEqual({
      legacyHarness: false, runtimes: [], instructions: [], lockedSource: null, unreadable: [],
    });
  });
});

describe('void-setup install command', () => {
  it('pins the source and selects every skill and both runtimes', () => {
    const command = installCommand({
      skills: ['void-tdd', 'void-setup'],
      source: { source: 'acme/harness', ref: 'v9.0.0' },
      runtimes: ['claude-code', 'codex'],
    });
    expect(command).toEqual([
      'npx', 'skills', 'add', 'acme/harness@v9.0.0',
      '-s', 'void-setup', 'void-tdd',
      '-a', 'claude-code', 'codex', '-y',
    ]);
  });

  it('accepts only a stable release tag, as the check and the version hook do', () => {
    const base = { skills: ['void-tdd'], runtimes: ['codex'] };
    expect(() => installCommand({ ...base, source: { source: 'o/r', ref: null } }))
      .toThrow('source must be pinned to a release tag');
    for (const ref of ['main', 'develop', 'v9', 'release/9.0', 'v9.1.0-rc.1']) {
      expect(() => installCommand({ ...base, source: { source: 'o/r', ref } }))
        .toThrow('source must be pinned to a release tag');
    }
    for (const ref of ['v9.0.0', 'v10.2.3']) {
      expect(installCommand({ ...base, source: { source: 'o/r', ref } })).toContain(`o/r@${ref}`);
    }
  });

  it('requires at least one known runtime', () => {
    const base = { skills: ['void-tdd'], source: { source: 'o/r', ref: 'v9.0.0' } };
    expect(() => installCommand({ ...base, runtimes: [] })).toThrow('choose at least one runtime');
    expect(() => installCommand({ ...base, runtimes: ['grok'] })).toThrow('unknown runtime: grok');
  });
});

describe('void-setup script', () => {
  const SKILL = fileURLToPath(new URL('../../packages/core/src/skills/void-setup', import.meta.url));

  function run(args: string[]) {
    const dir = project({
      'package.json': JSON.stringify({ dependencies: { react: '19.3.0' } }),
      'skills-lock.json': JSON.stringify({ version: 2, skills: { 'void-setup': { source: 'acme/harness', ref: 'v9.0.0' } } }),
    });
    mkdirSync(join(dir, '.claude/skills'), { recursive: true });
    symlinkSync(SKILL, join(dir, '.claude/skills/void-setup'));
    const result = spawnSync(process.execPath, ['.claude/skills/void-setup/scripts/analyze.mjs', ...args], {
      cwd: dir, encoding: 'utf8',
    });
    return { status: result.status, output: JSON.parse(result.stdout) };
  }

  it('runs through the symlinked skill folder and prints the whole-catalogue command, with no pack choice', () => {
    const { status, output } = run([]);
    expect(status).toBe(0);
    expect(output).not.toHaveProperty('proposals');
    expect(output).not.toHaveProperty('packs');
    expect(output.command).toEqual([
      'npx', 'skills', 'add', 'acme/harness@v9.0.0', '-s', ...CATALOGUE, '-a', 'claude-code', 'codex', '-y',
    ]);
    expect(output.commandError).toBeNull();
  });

  it('turns an option without a value into a command error', () => {
    const { status, output } = run(['--runtimes']);
    expect(status).toBe(0);
    expect(output.command).toBeNull();
    expect(output.commandError).toBe('--runtimes needs a comma-separated value');
  });
});
