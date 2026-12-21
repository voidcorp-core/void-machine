/**
 * Invariant: packages/cli/dist/core-assets is a faithful mirror of packages/core.
 *
 * The CLI ships packages/core as a committed mirror (packages/cli/dist/core-assets)
 * built by copy-core-assets.mjs. Version lockstep covers the manifests but NOT
 * the file contents, so editing a core hook/skill without rerunning
 * build:assets drifts the two copies silently (audit 2026-07-09, issue #66).
 *
 * This runs inside `pnpm test` (hence in CI) and fails on:
 *   - a modified core file not resynced,
 *   - a NEW core file not mirrored (the gap `git diff --quiet` misses — an
 *     untracked mirror file is invisible to it),
 *   - a deleted core file left orphaned in the mirror.
 * Test files are excluded.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const CORE = resolve(process.cwd(), 'packages/core/dist');
const MIRROR = resolve(process.cwd(), 'packages/cli/dist/core-assets');
/** Same test-file exclusion as copy-core-assets. */
function excluded(absPath: string): boolean {
  return absPath.endsWith('.test.ts');
}

/** Relative paths (from `root`) of every file under `root` not matched by `isExcluded`. */
function walk(root: string, isExcluded: (p: string) => boolean, dir: string = root, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (isExcluded(abs)) continue; // skip an excluded subtree wholesale
      walk(root, isExcluded, abs, out);
    } else if (entry.isFile() && !isExcluded(abs)) {
      out.push(relative(root, abs));
    }
  }
  return out;
}

describe('core-assets mirror', () => {
  it('mirrors every runtime file from packages/core with identical content', () => {
    const drifted: string[] = [];
    for (const rel of walk(CORE, excluded)) {
      const mirror = join(MIRROR, rel);
      try {
        if (readFileSync(join(CORE, rel)).equals(readFileSync(mirror))) continue;
        drifted.push(`content differs: ${rel}`);
      } catch {
        drifted.push(`missing in mirror: ${rel}`);
      }
    }
    expect(drifted, `run: pnpm --filter ./packages/cli build:assets`).toEqual([]);
  });

  it('contains no orphan file absent from packages/core', () => {
    const orphans: string[] = [];
    for (const rel of walk(MIRROR, excluded)) {
      try {
        statSync(join(CORE, rel));
      } catch {
        orphans.push(rel);
      }
    }
    expect(orphans, `stale mirror files; run: pnpm --filter ./packages/cli build:assets`).toEqual([]);
  });
});

// A stale already-dirty artifact must fail before any repair takes place.
it('checks assembly freshness without mutating the stale delivery', () => {
  const destination = mkdtempSync(join(tmpdir(), 'void delivery '));
  const copier = resolve('packages/cli/scripts/copy-core-assets.mjs');
  try {
    const built = spawnSync(process.execPath, [copier, destination], { encoding: 'utf8' });
    expect(built.status, built.stderr).toBe(0);
    const doctrine = join(destination, 'PHILOSOPHY.md');
    writeFileSync(doctrine, 'stale artifact\n');
    const checked = spawnSync(process.execPath, [copier, destination, '--check'], { encoding: 'utf8' });
    expect(checked.status).toBe(1);
    expect(readFileSync(doctrine, 'utf8')).toBe('stale artifact\n');
  } finally {
    rmSync(destination, { recursive: true, force: true });
  }
});

// The copier empties its destination before refilling it. A retired option, or a
// relative path, must be refused before it can name a directory to delete.
it.each([
  [['--pack', 'pack-monorepo'], 'pack-monorepo'],
  [['pack-monorepo'], 'pack-monorepo'],
  [['--all-packs'], 'kept'],
  [[join(tmpdir(), 'a'), join(tmpdir(), 'b')], 'kept'],
])('refuses %j before deleting anything', (args, directory) => {
  const cwd = mkdtempSync(join(tmpdir(), 'void-copier-args '));
  const copier = resolve('packages/cli/scripts/copy-core-assets.mjs');
  try {
    mkdirSync(join(cwd, directory));
    writeFileSync(join(cwd, directory, 'owned.txt'), 'project file\n');
    const result = spawnSync(process.execPath, [copier, ...args], { cwd, encoding: 'utf8' });
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(/usage: copy-core-assets\.mjs/);
    expect(readFileSync(join(cwd, directory, 'owned.txt'), 'utf8')).toBe('project file\n');
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
