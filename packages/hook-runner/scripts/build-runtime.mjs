// tdd-cover: e2e packages/hook-runner/src/cli.test.ts
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Remove esbuild's host-dependent module-path comments from the output.
function stripModulePaths(outfile) {
  writeFileSync(outfile, readFileSync(outfile, 'utf8').replace(/^\/\/ [^\r\n]*\.(?:m?js|tsx?)\r?\n/gm, ''));
}

// One builder owns the published and source-self-host artifact.
// https://esbuild.github.io/api/#bundle, #define, #legal-comments
export async function buildHookRuntime({ root, outfile }) {
  await build({
    absWorkingDir: root, entryPoints: [join(root, 'packages/hook-runner/src/cli.ts')],
    alias: { '@voidcorp/mission-engine/events': join(root, 'packages/mission-engine/src/events/index.ts') },
    bundle: true, platform: 'node', format: 'esm', target: 'node24', outfile,
    // YAML's Node distribution is CommonJS and imports the built-in process module.
    banner: { js: "import { createRequire as createNodeRequire } from 'node:module'; const require = createNodeRequire(import.meta.url);" },
  });
  stripModulePaths(outfile);
}

// A 9.0 hook script shipped inside a skill folder. Consumers run it with their
// own Node, so it targets the oldest maintained line, not ours.
async function buildSkillScript({ root, entry, outfile }) {
  await build({
    absWorkingDir: root, entryPoints: [join(root, entry)],
    bundle: true, platform: 'node', format: 'esm', target: 'node22', outfile, legalComments: 'none',
    banner: { js: `// Generated from ${entry} by pnpm derive; do not edit.` },
  });
  stripModulePaths(outfile);
}

export const buildSecretGuard = ({ root, outfile }) =>
  buildSkillScript({ root, entry: 'packages/hook-runner/src/secret-guard-cli.ts', outfile });

export const buildVersionCheck = ({ root, outfile }) =>
  buildSkillScript({ root, entry: 'packages/hook-runner/src/version-check-cli.ts', outfile });
