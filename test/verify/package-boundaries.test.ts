import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const repository = resolve(import.meta.dirname, '../..');
const manifest = JSON.parse(readFileSync(join(repository, 'package.json'), 'utf8'));
const packages = ['hook-runner', 'mission-engine', 'void-machine', 'packs/pack-monorepo', 'packs/pack-nextjs'];
let root: string;

function write(path: string, content: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

function cruise() {
  return spawnSync('pnpm', ['run', 'boundaries:check'], {
    cwd: root, encoding: 'utf8', timeout: 10_000,
  });
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'package-boundaries-'));
  write('package.json', JSON.stringify({ private: true, scripts: manifest.scripts }));
  const config = join(repository, 'dependency-cruiser.config.json');
  if (existsSync(config)) cpSync(config, join(root, 'dependency-cruiser.config.json'));
  write('packages/cli/tsconfig.json', JSON.stringify({ compilerOptions: {
    module: 'ESNext', moduleResolution: 'Bundler', target: 'ES2022',
    paths: { '@probe/*': ['../../*'] },
  } }));
  write('packages/cli/src/index.ts', 'export const value = 1;\n');
  write('apps/probe/src/index.ts', 'export const value = 1;\n');
  mkdirSync(join(root, 'node_modules/@voidcorp'), { recursive: true });
  symlinkSync(join(repository, 'node_modules/.bin'), join(root, 'node_modules/.bin'), 'dir');
  for (const name of packages) {
    const path = `packages/${name}`;
    write(`${path}/src/private.ts`, 'export const value = 1;\n');
    write(`${path}/src/index.ts`, 'export { value } from "./private.js";\n');
    write(`${path}/dist/private.js`, 'export const value = 1;\n');
    write(`${path}/dist/index.js`, 'export { value } from "./private.js";\n');
    cpSync(join(repository, path, 'package.json'), join(root, path, 'package.json'));
    symlinkSync(join(root, path), join(root, 'node_modules/@voidcorp', name.split('/').at(-1) ?? name), 'dir');
  }
  write('packages/packs/pack-monorepo/dist/result.js', 'export const value = 1;\n');
  write('packages/packs/pack-nextjs/dist/async/index.js', 'export const value = 1;\n');
  write('packages/mission-engine/dist/events/index.js', 'export const value = 1;\n');
  write('packages/mission-engine/dist/session/index.js', 'export const value = 1;\n');
  write('packages/void-machine/dist/application/doctor.js', 'export const value = 1;\n');
  write('packages/void-machine/dist/application/agents.js', 'export const value = 1;\n');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function refused(path: string, specifier: string, rule: string): void {
  write(path, `import * as imported from ${JSON.stringify(specifier)}; export { imported };\n`);
  const result = cruise();
  expect(result.error).toBeUndefined();
  expect(result.status).toBe(1);
  expect(result.stdout + result.stderr).toContain(rule);
  expect(result.stdout + result.stderr).toContain(path);
}

describe('installed standard package boundary command', () => {
  it('accepts public roots, subpaths, the exported hook source and same-package internals', () => {
    const imports = ['hook-runner', 'mission-engine', 'mission-engine/events', 'mission-engine/session',
      'void-machine', 'void-machine/agents', 'pack-monorepo', 'pack-monorepo/result',
      'pack-nextjs', 'pack-nextjs/async'];
    write('apps/probe/src/index.ts', imports.map((name, index) =>
      `export * as public${index} from '@voidcorp/${name}';`).join('\n'));
    const result = cruise();
    expect(result.error).toBeUndefined();
    expect(result.status, result.stdout + result.stderr).toBe(0);
    expect(result.stdout).toContain('no dependency violations found');
  });

  it.each(['../../../../apps/probe/src/index.js', '@probe/apps/probe/src/index.ts'])(
    'rejects a package importing an app through %s', specifier => {
      refused('packages/packs/pack-nextjs/src/consumer.ts', specifier, 'packages-do-not-import-apps');
    },
  );
  it.each(['../../cli/src/internal.js', '@probe/packages/cli/src/internal.ts'])(
    'keeps core independent, including tests, through %s', specifier => {
      write('packages/cli/src/internal.ts', 'export const value = 1;\n');
      refused('packages/core/src/consumer.test.ts', specifier, 'core-does-not-import-internal-packages');
    },
  );
  it.each(packages)('rejects private source and built imports into %s', name => {
    for (const directory of ['src', 'dist']) {
      refused('apps/probe/src/consumer.ts', `../../../packages/${name}/${directory}/private.js`, 'no-private-package-imports');
    }
  });
  it('does not make a filename public merely because it starts with an exported JSON filename', () => {
    write('packages/packs/pack-monorepo/dist/tsconfig.strict.json-private.js', 'export const value = 1;\n');
    refused('apps/probe/src/consumer.ts', '../../../packages/packs/pack-monorepo/dist/tsconfig.strict.json-private.js', 'no-private-package-imports');
  });
  it('rejects a private target reached through a TypeScript alias', () => {
    refused('apps/probe/src/consumer.ts', '@probe/packages/packs/pack-monorepo/src/private.ts', 'no-private-package-imports');
  });
  it.each(['@probe/missing.ts', '@voidcorp/pack-monorepo/src/private'])(
    'rejects incomplete resolution of %s', specifier => {
      refused('apps/probe/src/consumer.ts', specifier, 'no-unresolved');
    },
  );
  it('requires the compiled public export even when its source exists', () => {
    rmSync(join(root, 'packages/packs/pack-monorepo/dist/result.js'));
    write('packages/packs/pack-monorepo/src/result.ts', 'export const value = 1;\n');
    refused('apps/probe/src/consumer.ts', '@voidcorp/pack-monorepo/result', 'no-unresolved');
  });
});
