#!/usr/bin/env node
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { buildHookRuntime, buildSecretGuard, buildVersionCheck } from './build-runtime.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const OUTPUTS = [
  [buildHookRuntime, join(ROOT, 'packages/core/dist/hooks/_void-hook.mjs')],
  [buildSecretGuard, join(ROOT, 'packages/core/src/skills/void-security/scripts/guard.mjs')],
  [buildVersionCheck, join(ROOT, 'packages/core/src/skills/void-setup/scripts/version-check.mjs')],
];
if (process.argv.includes('--check')) {
  const temporary = await mkdtemp(join(tmpdir(), 'hook-check-'));
  try {
    for (const [builder, output] of OUTPUTS) {
      const expected = join(temporary, 'hook.mjs');
      await builder({ root: ROOT, outfile: expected });
      if (!(await readFile(expected)).equals(await readFile(output))) {
        throw new Error(`Stale hook delivery: ${output}. Run pnpm derive.`);
      }
    }
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
} else {
  for (const [builder, output] of OUTPUTS) await builder({ root: ROOT, outfile: output });
}
