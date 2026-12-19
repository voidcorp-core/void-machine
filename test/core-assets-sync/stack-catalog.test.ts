import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('ships the same portable stack catalogue on repeated assemblies, readable by JSON alone', () => {
  const destination = mkdtempSync(join(tmpdir(), 'stack-catalog-delivery-'));
  const copier = resolve('packages/cli/scripts/copy-core-assets.mjs');
  const catalog = join(destination, 'data/stack-catalog.json');
  try {
    const first = spawnSync(process.execPath, [copier, destination], { encoding: 'utf8', timeout: 5_000 });
    expect(first.status, first.stderr).toBe(0);
    expect(existsSync(catalog), 'assembly must deliver data/stack-catalog.json').toBe(true);
    const bytes = readFileSync(catalog, 'utf8');
    const parsed = JSON.parse(bytes);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.core.name).toBe('harness');
    expect(parsed.core.skills.length).toBeGreaterThan(0);
    expect(parsed.packs.map((pack: { name: string }) => pack.name)).toEqual([
      'harness-monorepo', 'harness-react', 'harness-nextjs',
      'harness-server', 'harness-pwa', 'harness-mobile',
    ]);
    expect(parsed.packs.every((pack: { skills: object[] }) => pack.skills.length > 0)).toBe(true);
    expect(bytes).not.toContain(process.cwd());
    expect(bytes).not.toContain('.void/');
    const second = spawnSync(process.execPath, [copier, destination], { encoding: 'utf8', timeout: 5_000 });
    expect(second.status, second.stderr).toBe(0);
    expect(readFileSync(catalog, 'utf8')).toBe(bytes);

    // An isolated reader needs only this JSON file, not main.js or any CLI module.
    const reader = spawnSync(process.execPath, [
      '--permission', `--allow-fs-read=${catalog}`, '--input-type=module', '-e',
      'import { readFileSync } from "node:fs"; JSON.parse(readFileSync(process.argv[1], "utf8"));',
      catalog,
    ], { cwd: destination, encoding: 'utf8', timeout: 5_000 });
    expect(reader.status, reader.stderr).toBe(0);
  } finally {
    rmSync(destination, { recursive: true, force: true });
  }
});
