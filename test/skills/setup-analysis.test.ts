/**
 * void-setup analyses a project before proposing an installation. The analysis
 * runs inside the consumer project, from the installed skill folder, so the pack
 * catalogue travels with the skill as data. These tests hold the signals, the
 * proposal and the exact command, and keep the catalogue equal to the packs.
 */
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- plain ESM script shipped inside the skill folder, without type declarations
import { installCommand, proposePacks, readSignals } from '../../packages/core/src/skills/void-setup/scripts/analyze.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const CATALOGUE = JSON.parse(readFileSync(join(ROOT, 'packages/core/src/skills/void-setup/packs.json'), 'utf8'));
const skillDirs = (dir: string) => readdirSync(join(ROOT, dir)).sort();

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

const CANONICAL = JSON.parse(readFileSync(join(ROOT, 'packages/core/src/data/packs.json'), 'utf8'));

describe('void-setup pack catalogue', () => {
  it('lists every core skill as the base and every pack with its skills', () => {
    expect(CATALOGUE.base).toEqual(skillDirs('packages/core/src/skills'));
    const packs = readdirSync(join(ROOT, 'packages/packs')).map((dir) => dir.replace(/^pack-/, '')).sort();
    expect(Object.keys(CATALOGUE.packs).sort()).toEqual(packs);
    for (const pack of packs) {
      expect(CATALOGUE.packs[pack].skills).toEqual(skillDirs(`packages/packs/pack-${pack}/src/skills`));
    }
  });

  it('carries the detection signals of the canonical pack data unchanged', () => {
    for (const entry of CANONICAL) {
      expect(CATALOGUE.packs[entry.name.replace(/^harness-/, '')].signals).toEqual(entry.signals);
    }
  });
});

const catalogue = {
  base: ['void-tdd'],
  packs: {
    monorepo: { skills: [], signals: { rootFiles: ['turbo.json'], workspaceFiles: [], dependencies: ['^(turbo|@turbo/)'] } },
    pwa: { skills: [], signals: { rootFiles: [], workspaceFiles: ['public/manifest.json'], dependencies: ['(@serwist/|serwist)'] } },
    react: { skills: [], signals: { rootFiles: [], workspaceFiles: [], dependencies: ['^(react|react-dom)$'] } },
    server: { skills: [], signals: { rootFiles: [], workspaceFiles: [], dependencies: ['^next$', '^(hono|@hono/)'] } },
  },
};

describe('void-setup signals', () => {
  it('reads dependencies and signal files across the root and one level of workspaces', () => {
    const dir = project({
      'package.json': JSON.stringify({ workspaces: ['apps/*'], devDependencies: { turbo: '2.5.0' } }),
      'turbo.json': '{}',
      'apps/web/package.json': JSON.stringify({ dependencies: { next: '16.5.0', react: '19.3.0' } }),
      'apps/web/public/manifest.json': '{}',
      'apps/app/package.json': JSON.stringify({ dependencies: { expo: '55.0.0' } }),
    });
    const signals = readSignals(dir, catalogue);
    expect(signals.dependencies).toEqual(['expo', 'next', 'react', 'turbo']);
    expect(signals.workspaces).toEqual(['apps/app', 'apps/web']);
    expect(signals.files).toEqual(['apps/web/public/manifest.json', 'turbo.json']);
  });

  it('reads pnpm workspaces and the installed harness state', () => {
    const dir = project({
      'package.json': JSON.stringify({ dependencies: {} }),
      'pnpm-workspace.yaml': "packages:\n  - 'packages/*'\n",
      'packages/ui/package.json': JSON.stringify({ dependencies: { react: '19.3.0' } }),
      '.void/config.json': '{}',
      'AGENTS.md': '# agents',
      '.claude/settings.json': '{}',
      'skills-lock.json': JSON.stringify({ version: 2, skills: { 'void-setup': { source: 'acme/harness', ref: 'v9.0.0' } } }),
    });
    const signals = readSignals(dir, catalogue);
    expect(signals.workspaces).toEqual(['packages/ui']);
    expect(signals.legacyHarness).toBe(true);
    expect(signals.runtimes).toEqual(['claude-code']);
    expect(signals.instructions).toEqual(['AGENTS.md']);
    expect(signals.lockedSource).toEqual({ source: 'acme/harness', ref: 'v9.0.0' });
  });

  it('reports an empty project without inventing signals', () => {
    expect(readSignals(project({}), catalogue)).toMatchObject({
      dependencies: [], workspaces: [], files: [], legacyHarness: false,
      runtimes: [], instructions: [], lockedSource: null,
    });
  });
});

describe('void-setup proposal', () => {
  it('proposes each pack from the first signal that matches, in pack order', () => {
    expect(proposePacks({ dependencies: ['next', 'react-dom'], files: [] }, catalogue)).toEqual([
      { pack: 'react', because: 'react-dom' },
      { pack: 'server', because: 'next' },
    ]);
    expect(proposePacks({ dependencies: [], files: ['turbo.json', 'apps/web/public/manifest.json'] }, catalogue))
      .toEqual([
        { pack: 'monorepo', because: 'turbo.json' },
        { pack: 'pwa', because: 'apps/web/public/manifest.json' },
      ]);
  });

  it('proposes no pack without evidence', () => {
    expect(proposePacks({ dependencies: ['lodash'], files: [] }, catalogue)).toEqual([]);
  });
});

describe('void-setup install command', () => {
  it('pins the source and selects the base, the packs and both runtimes', () => {
    const command = installCommand({
      catalogue: { base: ['void-tdd', 'void-setup'], packs: { react: { skills: ['void-form-pattern'] } } },
      packs: ['react'],
      source: { source: 'acme/harness', ref: 'v9.0.0' },
      runtimes: ['claude-code', 'codex'],
    });
    expect(command).toEqual([
      'npx', 'skills', 'add', 'acme/harness@v9.0.0',
      '-s', 'void-form-pattern', 'void-setup', 'void-tdd',
      '-a', 'claude-code', 'codex', '-y',
    ]);
  });

  it('refuses an unknown pack and an unpinned source', () => {
    const catalogue = { base: ['void-tdd'], packs: {} };
    expect(() => installCommand({ catalogue, packs: ['rails'], source: { source: 'o/r', ref: 'v1' }, runtimes: ['codex'] }))
      .toThrow('unknown pack: rails');
    expect(() => installCommand({ catalogue, packs: [], source: { source: 'o/r', ref: null }, runtimes: ['codex'] }))
      .toThrow('source must be pinned to a tag');
  });
});
