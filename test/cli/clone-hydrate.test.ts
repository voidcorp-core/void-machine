// @test-resource subprocess
// Guards carried over from the retired pack reconciliation tests: a real clone is
// restored by `hydrate` with nothing selected, and a configuration that is not a
// JSON object is refused before any install, left byte for byte.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hydrate } from '../../packages/cli/src/commands/hydrate.js';
import { init } from '../../packages/cli/src/commands/init.js';

const ARGS = ['--runtime', 'both', '--no-interactive'];
const CORE_SKILLS = resolve(import.meta.dirname, '../../packages/core/src/skills');
const CATALOGUE = readdirSync(CORE_SKILLS).filter(name => existsSync(join(CORE_SKILLS, name, 'SKILL.md')));
let root: string;
let previousCwd: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'void-clone-hydrate-'));
  previousCwd = process.cwd();
  process.chdir(root);
  vi.spyOn(process.stdout, 'write').mockImplementation((): boolean => true);
  vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
    throw new Error(`process.exit(${String(code ?? 0)})`);
  }) as never);
});
afterEach(() => {
  process.chdir(previousCwd);
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

function readConfig(): Record<string, unknown> {
  return JSON.parse(readFileSync('.void/config.json', 'utf8'));
}
function catalogueInstalled(): boolean[] {
  return ['.claude', '.agents'].flatMap(runtime =>
    CATALOGUE.map(skill => existsSync(join(runtime, 'skills', skill, 'SKILL.md'))));
}

describe('a clone of an installed project', () => {
  it('restores the whole catalogue through hydrate, with no selection, and keeps the config', async () => {
    execFileSync('git', ['init', '-q']);
    await init(ARGS);
    const before = readConfig();
    execFileSync('git', ['add', '.']);
    execFileSync('git', ['-c', 'user.name=Void Test', '-c', 'user.email=void@example.test',
      'commit', '-qm', 'test: seed installed project']);
    const clone = mkdtempSync(join(tmpdir(), 'void-clone-'));
    try {
      execFileSync('git', ['clone', '-q', root, clone]);
      process.chdir(clone);
      expect(readConfig()).toEqual(before);
      expect(catalogueInstalled().every(present => !present)).toBe(true);
      await hydrate(['--runtime', 'both']);
      expect(readConfig()).toEqual(before);
      expect(catalogueInstalled().every(present => present)).toBe(true);
    } finally {
      process.chdir(root);
      rmSync(clone, { recursive: true, force: true });
    }
  });
});

describe('a configuration that is not a JSON object', () => {
  it.each(['{ broken', '[]', '"not an object"', 'null'])('is refused unchanged before any install: %s', async body => {
    mkdirSync('.void');
    writeFileSync('.void/config.json', body);
    await expect(init(ARGS)).rejects.toThrow(/\.void\/config\.json/);
    expect(readFileSync('.void/config.json', 'utf8')).toBe(body);
    expect(existsSync('.void/install-manifest.json')).toBe(false);
  });
});
