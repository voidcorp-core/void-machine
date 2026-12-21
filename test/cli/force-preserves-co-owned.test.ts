// @test-resource subprocess
/**
 * `--force` answers a conflict on a MANAGED asset -- a file the harness owns
 * alone and can prove it wrote. It was never an answer about a CO-OWNED file,
 * where the project owns every line outside the marked block.
 *
 * Conflating the two cost a monorepo its whole enforcement floor: `--force`,
 * suggested by the harness's own error message to unblock two hooks, rewrote
 * `paths.business` back to the single-app default. The config stayed valid, so
 * nothing went red -- it just pointed at a directory holding no code.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CO_OWNED_FILES } from '../../packages/cli/src/lib/co-owned.js';
import { init } from '../../packages/cli/src/commands/init.js';
import { update } from '../../packages/cli/src/commands/update.js';

let dir: string;
let cwd: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'void-force-'));
  cwd = process.cwd();
  process.chdir(dir);
});
afterEach(() => {
  process.chdir(cwd);
  rmSync(dir, { recursive: true, force: true });
});

function readConfig(): { paths?: Record<string, unknown>; packs?: Record<string, string> } {
  return JSON.parse(readFileSync(join(dir, '.void', 'config.json'), 'utf8'));
}

describe('--force never seizes a co-owned file', () => {
  it('keeps the multi-path business globs a monorepo tuned by hand', async () => {
    await init(['--runtime', 'claude', '--no-interactive']);
    const seeded = readConfig();
    writeFileSync(
      join(dir, '.void', 'config.json'),
      `${JSON.stringify(
        { ...seeded, paths: { ...seeded.paths, business: ['apps/*/src/**', 'packages/*/src/**'], tests: 'packages/*/src/**/*.test.ts' } },
        null,
        2,
      )}\n`,
    );

    await init(['--runtime', 'claude', '--no-interactive', '--force']);

    const after = readConfig();
    expect(after.paths?.business).toEqual(['apps/*/src/**', 'packages/*/src/**']);
    expect(after.paths?.tests).toBe('packages/*/src/**/*.test.ts');
  });

  it('keeps every other hand-tuned key, not just paths', async () => {
    await init(['--runtime', 'claude', '--no-interactive']);
    const seeded = readConfig();
    writeFileSync(
      join(dir, '.void', 'config.json'),
      `${JSON.stringify({ ...seeded, modes: { tdd: 'strict' } }, null, 2)}\n`,
    );

    await init(['--runtime', 'claude', '--no-interactive', '--force']);

    expect(readConfig().modes).toEqual({ tdd: 'strict' });
  });

  // The broad net. Each co-owned file gets a line only the project would write,
  // and --force must not cost a single one of them. Written against the list
  // itself rather than the two files that were reported, so a future path that
  // starts seizing a co-owned file fails here instead of in someone's repo.
  it('leaves the project lines in every co-owned file untouched', async () => {
    await init(['--runtime', 'claude', '--no-interactive']);
    const marks: Record<string, string> = {};
    for (const path of CO_OWNED_FILES) {
      if (path === '.void/config.json') continue; // asserted structurally above
      const target = join(dir, ...path.split('/'));
      if (!existsSync(target)) continue;
      // Marked in the file's own grammar. A text line appended to JSON makes it
      // unparseable, which is a separate refusal case exercised below.
      const mark = `void-force-test-mark-for-${path}`;
      marks[path] = mark;
      const before = readFileSync(target, 'utf8');
      if (path.endsWith('.json')) {
        writeFileSync(target, `${JSON.stringify({ ...JSON.parse(before), [mark]: true }, null, 2)}\n`);
      } else {
        writeFileSync(target, `${before}\n${mark}\n`);
      }
    }
    expect(Object.keys(marks).length).toBeGreaterThan(0);

    await init(['--runtime', 'claude', '--no-interactive', '--force']);

    for (const [path, mark] of Object.entries(marks)) {
      expect(readFileSync(join(dir, ...path.split('/')), 'utf8'), `${path} lost its project line`)
        .toContain(mark);
    }
  });

  it('preserves unreadable consent instead of reviving legacy authority under force', async () => {
    await init(['--runtime', 'claude', '--no-interactive']);
    const bytes = '{ "autopilot": { "enabled": false,\n';
    writeFileSync(join(dir, '.void', 'config.json'), bytes);
    await expect(init(['--runtime', 'claude', '--no-interactive', '--force']))
      .rejects.toThrow(/unreadable configuration/);
    expect(readFileSync(join(dir, '.void/config.json'), 'utf8')).toBe(bytes);
  });

  it.each([true, false, 'invalid'])('preserves the co-owned authority %s while retiring legacy pack pins and across update', async enabled => {
    await init(['--runtime', 'claude', '--no-interactive']);
    const autopilot = { enabled, schemaVersion: 2, customFutureRestriction: ['preserve'] };
    const historical = join(dir, '.void/program.md');
    const history = 'Customized programme with old consent; preserve byte for byte.\n';
    writeFileSync(historical, history);
    const packs = { '@voidcorp/harness-react': '^3.1.0' };
    writeFileSync(join(dir, '.void/config.json'), JSON.stringify({ ...readConfig(), autopilot, packs }));
    await init(['--runtime', 'claude', '--no-interactive', '--force', '--pack', 'react']);
    expect(readConfig()).toHaveProperty('autopilot', autopilot);
    expect(readConfig()).not.toHaveProperty('packs');
    expect(readFileSync(historical, 'utf8')).toBe(history);
    await update([]);
    expect(readConfig()).toHaveProperty('autopilot', autopilot);
    expect(readFileSync(historical, 'utf8')).toBe(history);
  });

});

describe('mono-app defaults and existing installations', () => {
  it.each([{ business: 'apps/*/src/**' }, { business: 'services/**' }, { business: ['services/**', 'domain/**'] }])(
    'preserves existing business scope $business across init and update', async ({ business }) => {
      await init(['--runtime', 'claude', '--no-interactive']);
      const config = { ...readConfig(), paths: { business, spikes: ['services/spike-*'] } };
      writeFileSync(join(dir, '.void/config.json'), JSON.stringify(config));
      await init(['--runtime', 'claude', '--no-interactive']);
      expect(readConfig().paths).toEqual(config.paths);
      await update([]);
      expect(readConfig().paths).toEqual(config.paths);

    },
  );
});
