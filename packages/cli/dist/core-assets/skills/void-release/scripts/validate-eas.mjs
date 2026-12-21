#!/usr/bin/env node
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// Resolve from the target project, independently of the skill location.
async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1 || args[0].startsWith('-')) {
    throw new Error('Usage: node validate-eas.mjs <project-directory>');
  }
  const project = resolve(args[0]);
  const projectRequire = createRequire(resolve(project, 'package.json'));
  let eas;
  let version;
  try {
    eas = projectRequire('@expo/eas-json');
    version = projectRequire('@expo/eas-json/package.json').version;
  } catch (error) {
    throw new Error(
      'Cannot load the project dependency @expo/eas-json@28.2.0. '
      + 'Declare and install it with the project package manager before running this check.',
      { cause: error },
    );
  }
  const { EasJsonAccessor, EasJsonUtils, Platform } = eas;
  const accessor = EasJsonAccessor.fromProjectPath(project);
  await accessor.readAsync();
  const profiles = await EasJsonUtils.getBuildProfileNamesAsync(accessor);
  let resolutions = 0;
  for (const profile of profiles) {
    for (const platform of [Platform.ANDROID, Platform.IOS]) {
      await EasJsonUtils.getBuildProfileAsync(accessor, platform, profile);
      resolutions += 1;
    }
  }
  process.stdout.write(
    `eas.json: schema valid; ${profiles.length} build profiles, ${resolutions} profile and platform `
    + `resolutions for Android and iOS (@expo/eas-json ${version}). No build or remote state checked.\n`,
  );
}

try {
  await main();
} catch (error) {
  process.stderr.write(`EAS validation failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
