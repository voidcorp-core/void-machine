import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dir = new URL('../../packages/core/src/skills/void-release/', import.meta.url);
const raw = readFileSync(new URL('SKILL.md', dir), 'utf8');
const body = raw.replace(/^---[\s\S]*?---\n/, '');
const reference = readFileSync(new URL('references/stack-examples.md', dir), 'utf8');
/**
 * Sentences in order. Line breaks between words become one space; a code span keeps its exact
 * text, even across lines, so a padded or broken directive changes the pinned text.
 */
const sentencesOf = (text: string): string[] =>
  text
    .replace(/^[ \t]*- /gm, '')
    .replace(/`[^`]*`|(?:\n[ \t]*)+/g, (match) => (match.startsWith('`') ? match : ' '))
    .trim()
    .split(/(?<=[.;]) /);
/**
 * Each section as a heading and its sentences, after the text before the first section under the
 * empty heading. A list, not a map: a repeated or empty heading cannot hide another section, and
 * deeper headings stay inside the sentences, so a rule cannot be relabelled.
 */
const sectionsOf = (text: string): Array<readonly [string, string[]]> => {
  const [preamble = '', ...parts] = text.split(/^## /m);
  const sections = parts.map((part) => {
    const [heading = '', ...rest] = part.split('\n');
    return [heading, sentencesOf(rest.join('\n'))] as const;
  });
  return preamble.trim() === '' ? sections : [['', sentencesOf(preamble)] as const, ...sections];
};

/** The whole frontmatter, so a continuation line cannot extend the parsed description. */
const FRONTMATTER = "---\nname: void-release\ndescription: Make what ships reproducible and compatible. Build cache, build variants, native projects, over-the-air updates, rollout and recovery. Use when changing builds or updates.\n---\n";

/*
 * Every sentence below is pinned, in order, under its heading. A rule or a framework fact cannot
 * be dropped, negated, weakened or moved without changing these lists in the same commit.
 */
const RULES: Array<readonly [string, string[]]> = [
  [
    '',
    [
      '# Release What ships must be the build you tested, and an update must only reach builds that can run it.',
      'Read the installed tool versions first;',
      'their official docs own syntax and defaults.',
      'Tool-specific facts are in `references/stack-examples.md`.',
    ],
  ],
  [
    'Build graph and cache',
    [
      'Match the task graph to the artifacts packages actually export and generate.',
      'Declare every file a consumer needs restored, including reports when they matter.',
      'An empty or omitted output list caches no files.',
      'Setting cache inputs replaces the defaults;',
      'extend them explicitly when you mean to add.',
      'No task depends on a long-running task.',
      'Readiness of a running service needs its own check.',
      'Disable caching for a task whose external effect must run every time.',
      'Remote caching earns its setup through measured repeated work and acceptable artifact exposure.',
      'Give each cached task an output directory no other task writes.',
      'A dry run proves the selected graph, not a successful build or restored files.',
      'Prove a cache claim by changing an input and seeing the task run again, then removing an artifact and seeing it restored without the task running.',
    ],
  ],
  [
    'Build variants',
    [
      'Name the audiences, native variants and destinations first;',
      'a profile count is not a goal.',
      'Give variants distinct application identifiers when they must coexist on one device.',
      'Check backend, account and data isolation separately;',
      'signing does not isolate data.',
      "Set each variant's environment and update channel explicitly.",
      'A variant name binds neither.',
      'Treat committed and bundled configuration as public.',
      'A secret embedded in the app is not protected, whatever its visibility setting;',
      "keep build credentials in the build service's secret store.",
      'Choose version management and credential ownership for the real store flow, and verify signing and submission with their own tools.',
    ],
  ],
  [
    'Native project ownership',
    [
      'Establish whether native directories are generated or maintained by hand, and keep that choice.',
      'When they are generated, keep durable changes in configuration, plugins or modules;',
      'a hand edit is lost at the next generation.',
      'A clean regeneration deletes the native directories: it is never a harmless check.',
      'Prefer a compatible existing library for a capability;',
      'write native code only for the gap.',
      "Check each plugin's supported platform versions and how plugins combine before adding one.",
      'Check a claim at its level: resolved configuration proves the composed values, not that each plugin accepts its options or that plugins compose;',
      'introspection proves some native values;',
      'only the expected native output, a native build and a device prove behaviour.',
    ],
  ],
  [
    'Over-the-air updates',
    [
      'An update may change only code and assets the installed native build can run.',
      'A change to native modules, permissions, native resources or native configuration, including a configuration value or a plugin option, needs a new binary, released to its store users.',
      'An unchanged plugin list proves nothing.',
      'A matching runtime version selects builds;',
      'it does not prove the code is compatible.',
      'Reusing a runtime version after a native change lets a broken update through.',
      'Preview on a channel and a branch separate from production, with a release-like build of the target runtime.',
      'Never repoint production to test a branch: every compatible user would receive it.',
      'Publish each update with the environment values of the build it targets.',
      'Record the tested update, runtime, platforms, environment and destination.',
      'Exercise cold launch, cached launch and offline launch on the intended build, and check which update actually runs.',
      "Get the release owner's authorization before publishing, changing a channel mapping or promoting.",
      'Roll out gradually with an error threshold that stops the rollout.',
      "An update applied during a session reloads the app: preserve the user's work, explain the interruption, and never block launch on a network failure.",
      'Keep a known-good compatible update and a tested recovery path.',
      'Rolling back code does not undo persisted data migrations: check what the newer update wrote locally before restoring.',
      'Deleting an update does not remove it from devices that cached it.',
      'Publishing does not prove installation: a device can download now and apply at a later launch.',
    ],
  ],
  [
    'Evidence',
    [
      'Report the versions, variants, runtimes, update ids and checks actually run.',
      'Label signing, device, cloud-build and rollout behaviour that was not observed;',
      'a local build does not prove a cloud build.',
    ],
  ],
];

const REFERENCE: Array<readonly [string, string[]]> = [
  [
    '',
    [
      '# Stack examples Load the section whose files the change touches.',
      'Each line is a known trap in the version named;',
      'recheck the installed version before relying on it.',
    ],
  ],
  [
    'Turborepo (`turbo.json`), reviewed on 2.11.14',
    [
      '`dependsOn`: `^build` runs `build` in dependency packages, `build` in the same package, `package#task` in a named package.',
      'A bare `db:generate` stays local.',
      'Omitted `outputs` and `outputs: []` both cache no files;',
      'logs are still cached while caching is on.',
      'Setting `inputs` replaces the defaults, gitignore handling included;',
      'keep them with `$TURBO_DEFAULT$`.',
      'Turbo rejects a dependency on a `persistent` task;',
      '`with` starts companions without readiness.',
      '`--dry=json` shows the selected graph;',
      "`--summarize` records a real run's hashes, inputs, outputs and durations.",
      'Verbose output is `--verbosity=2` or `-vv`, not `--verbose`.',
    ],
  ],
  [
    'EAS Build (`eas.json`), reviewed on EAS CLI 28.2.0',
    [
      'Development, preview and production are starting names, not a required set.',
      'Internal distribution is not TestFlight;',
      'iOS simulator and device builds differ.',
      "A profile's `environment` and update `channel` are explicit fields;",
      'the profile name binds neither.',
      'A development client ignores `channel`.',
      '`autoIncrement` is an option, not a requirement.',
      'Expo Router runs in Expo Go;',
      'a development build is needed for native modules absent from Expo Go and for Universal Links or App Links.',
      'Committed profile `env` values are public.',
      '`EXPO_PUBLIC_*` values read by client code are bundled.',
      'Build secrets go in EAS environment variables with `eas env:set --visibility secret`, under the transfer rules of `void-security`;',
      'a new variable set without a visibility in non-interactive mode is public.',
      'The retired `secret:create` recipe no longer applies.',
      'Secret variables do not exist outside Expo servers, so a local build needs its values supplied locally.',
      "`scripts/validate-eas.mjs`, run from this skill's directory, checks a real `eas.json` offline: `node scripts/validate-eas.mjs /absolute/path/to/expo-project`.",
      'It loads `@expo/eas-json` from the target project (reference 28.2.0), validates the schema and resolves every build profile for Android and iOS, exits 0 or 1, and writes nothing.',
      'It does not resolve submit profiles, evaluate dynamic app config, inspect credentials or remote channels, or build a binary.',
      'The project adopts that dependency explicitly;',
      'this skill installs nothing and registers no gate.',
      'Its errors and the upstream messages can quote input lines: keep diagnostics local and report only non-sensitive facts.',
    ],
  ],
  [
    'Expo configuration and native directories (`app.json`, `app.config.ts`, `ios/`, `android/`)',
    [
      'Prebuild is optional, and EAS Build does not run it when native directories exist.',
      '`npx expo prebuild --clean` deletes `ios/` and `android/` before regenerating them.',
      'A dynamic config receives the static config and returns the final object;',
      'it is not merged automatically and cannot return a Promise.',
      'Type it with `ExpoConfig` and `ConfigContext` from `expo/config` and check it with `satisfies`, not a cast.',
      '`npx expo config --json` resolves the composed config per environment;',
      '`npx expo config --type introspect --json` shows supported static mods only.',
      'Both run project code, so neither is a sandbox.',
      'A config plugin edits native files;',
      'an Expo Module adds Swift or Kotlin behaviour and may need a plugin as well.',
    ],
  ],
  [
    'Expo Updates (`expo-updates`, EAS Update)',
    [
      'Runtime policies: `fingerprint` follows inputs that may change native compatibility and costs more builds;',
      '`appVersion` and `nativeVersion` need a versioning discipline that separates incompatible binaries.',
      'Builds point to channels and channels to branches;',
      'the names need not match.',
      'Read the actual mapping before choosing a destination.',
      'Use the supported top-level `updates` configuration to choose when to check, download and apply.',
      'EAS CLI can delete updates, but deletion does not restore code already cached on devices.',
      'After launch, application code can fetch and reload an update;',
      'that reload follows the session rule above.',
    ],
  ],
];

describe('void-release states exactly its reviewed rules and tool facts', () => {
  it('states exactly the reviewed rules and frontmatter, in agnostic words', () => {
    expect(raw.match(/^---\n[\s\S]*?\n---\n/)?.[0]).toBe(FRONTMATTER);
    expect(sectionsOf(body)).toEqual(RULES);
    expect(raw).not.toMatch(/\b(Turbo|EAS|Expo|Next)\b/);
  });

  it('ships exactly the reviewed framework facts', () => {
    expect(sectionsOf(reference)).toEqual(REFERENCE);
  });
});
