# Stack examples

Load the section whose files the change touches. Each line is a known trap in the version named;
recheck the installed version before relying on it.

## Turborepo (`turbo.json`), reviewed on 2.11.14

- `dependsOn`: `^build` runs `build` in dependency packages, `build` in the same package,
  `package#task` in a named package. A bare `db:generate` stays local.
- Omitted `outputs` and `outputs: []` both cache no files; logs are still cached while caching is on.
- Setting `inputs` replaces the defaults, gitignore handling included; keep them with
  `$TURBO_DEFAULT$`.
- Turbo rejects a dependency on a `persistent` task; `with` starts companions without readiness.
- `--dry=json` shows the selected graph; `--summarize` records a real run's hashes, inputs, outputs
  and durations. Verbose output is `--verbosity=2` or `-vv`, not `--verbose`.

## EAS Build (`eas.json`), reviewed on EAS CLI 28.2.0

- Development, preview and production are starting names, not a required set. Internal
  distribution is not TestFlight; iOS simulator and device builds differ.
- A profile's `environment` and update `channel` are explicit fields; the profile name binds
  neither. A development client ignores `channel`. `autoIncrement` is an option, not a requirement.
- Expo Router runs in Expo Go; a development build is needed for native modules absent from Expo Go
  and for Universal Links or App Links.
- Committed profile `env` values are public. `EXPO_PUBLIC_*` values read by client code are bundled.
- Build secrets go in EAS environment variables with `eas env:set --visibility secret`, under the
  transfer rules of `void-security`; a new variable set without a visibility in non-interactive mode
  is public. The retired `secret:create` recipe no longer applies. Secret variables do not exist outside Expo servers, so a local build
  needs its values supplied locally.
- `scripts/validate-eas.mjs`, run from this skill's directory, checks a real `eas.json` offline:
  `node scripts/validate-eas.mjs /absolute/path/to/expo-project`. It loads `@expo/eas-json` from the
  target project (reference 28.2.0), validates the schema and resolves every build profile for
  Android and iOS, exits 0 or 1, and writes nothing. It does not resolve submit profiles, evaluate
  dynamic app config, inspect credentials or remote channels, or build a binary. The project adopts
  that dependency explicitly; this skill installs nothing and registers no gate. Its errors and
  the upstream messages can quote input lines: keep diagnostics local and report only
  non-sensitive facts.

## Expo configuration and native directories (`app.json`, `app.config.ts`, `ios/`, `android/`)

- Prebuild is optional, and EAS Build does not run it when native directories exist.
  `npx expo prebuild --clean` deletes `ios/` and `android/` before regenerating them.
- A dynamic config receives the static config and returns the final object; it is not merged
  automatically and cannot return a Promise. Type it with `ExpoConfig` and `ConfigContext` from
  `expo/config` and check it with `satisfies`, not a cast.
- `npx expo config --json` resolves the composed config per environment;
  `npx expo config --type introspect --json` shows supported static mods only. Both run project
  code, so neither is a sandbox.
- A config plugin edits native files; an Expo Module adds Swift or Kotlin behaviour and may need a
  plugin as well.

## Expo Updates (`expo-updates`, EAS Update)

- Runtime policies: `fingerprint` follows inputs that may change native compatibility and costs
  more builds; `appVersion` and `nativeVersion` need a versioning discipline that separates
  incompatible binaries.
- Builds point to channels and channels to branches; the names need not match. Read the actual
  mapping before choosing a destination.
- Use the supported top-level `updates` configuration to choose when to check, download and apply.
- EAS CLI can delete updates, but deletion does not restore code already cached on devices.
- After launch, application code can fetch and reload an update; that reload follows the session
  rule above.
