// @test-resource subprocess
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { init } from '../../packages/cli/src/commands/init.js';

const source = resolve('packages/core/src/skills/void-release/scripts/validate-eas.mjs');
const require = createRequire(import.meta.url);
const dependency = dirname(require.resolve('@expo/eas-json/package.json'));
let delivery: string;
let project: string;

beforeAll(async () => {
  delivery = mkdtempSync(join(tmpdir(), 'void-eas-delivery-'));
  const previous = process.cwd();
  try {
    process.chdir(delivery);
    await init(['--runtime', 'both', '--no-interactive']);
  } finally { process.chdir(previous); }
});
afterAll(() => rmSync(delivery, { recursive: true, force: true }));
beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), 'void-eas-project-'));
  mkdirSync(join(project, 'node_modules/@expo'), { recursive: true });
  symlinkSync(dependency, join(project, 'node_modules/@expo/eas-json'), 'junction');
});
afterEach(() => rmSync(project, { recursive: true, force: true }));

function run(script = source, args = [project]) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: delivery, encoding: 'utf8', timeout: 10_000,
  });
}
function config(value: object | string) {
  const content = typeof value === 'string' ? value : `${JSON.stringify(value, undefined, 2)}\n`;
  writeFileSync(join(project, 'eas.json'), content);
  return content;
}

const valid = { build: {
  base: { distribution: 'internal', env: { APP_VARIANT: 'preview' } },
  preview: { extends: 'base', android: { buildType: 'app-bundle' }, ios: { simulator: true } },
} };

describe('shipped offline EAS validation', () => {
  it.each(['.agents', '.claude'])('runs the delivered %s script using the target project dependency', runtime => {
    const content = config(valid);
    const script = join(delivery, runtime, 'skills/void-release/scripts/validate-eas.mjs');
    const result = run(script);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('2 build profiles, 4 profile and platform resolutions');
    expect(result.stdout).toContain('@expo/eas-json 28.2.0');
    expect(readFileSync(script)).toEqual(readFileSync(source));
    expect(readFileSync(join(project, 'eas.json'), 'utf8')).toBe(content);
  });

  it.each([
    { name: 'invalid enum', value: { build: { preview: { android: { buildType: 'aab' } } } }, error: /buildType.*app-bundle/s },
    { name: 'invalid iOS field', value: { build: { preview: { ios: { simulator: 'invalid' } } } }, error: /simulator.*boolean/s },
    { name: 'missing parent', value: { build: { preview: { extends: 'absent' } } }, error: /non-existent.*absent/s },
    {
      name: 'missing parent after a valid profile',
      value: { build: { first: { distribution: 'internal' }, second: { extends: 'absent' } } },
      error: /non-existent.*absent/s,
    },
    { name: 'cycle', value: { build: { preview: { extends: 'base' }, base: { extends: 'preview' } } }, error: /cycle/ },
    { name: 'malformed file', value: '{ broken', error: /invalid/i },
  ])('refuses $name and preserves the input', ({ value, error }) => {
    const content = config(value);
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(error);
    expect(result.stdout).toBe('');
    expect(readFileSync(join(project, 'eas.json'), 'utf8')).toBe(content);
  });

  it('accepts a schema-valid file without build profiles without claiming profile coverage', () => {
    config({});
    const result = run();
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('0 build profiles, 0 profile and platform resolutions');
  });

  it('reports the missing eas.json without creating it', () => {
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/eas.json.*not.*found/s);
  });

  it('requires an explicit project directory', () => {
    const result = run(source, []);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Usage:');
  });

  it('does not fall back to the harness dependency when the target has none', () => {
    config(valid);
    rmSync(join(project, 'node_modules'), { recursive: true, force: true });
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/project.*@expo\/eas-json@28\.2\.0/s);
  });
});
