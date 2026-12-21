---
name: void-eas-build-profile
description: Choose Expo build profiles, variants, environments and distribution. Validate eas.json offline with the official EAS schema and profile resolver; distinguish configuration checks from build evidence.
compatibility: Node.js >=20 and project dependency @expo/eas-json; tested with 28.2.0. No automatic dependency installation or EAS login.
---

# EAS build profiles

Use for an Expo app's build configuration. Read the project's Expo SDK, EAS CLI
and lockfile before choosing options. The [official configuration reference](https://docs.expo.dev/build/eas-json/)
owns their syntax and defaults; avoid maintaining a second template here.

## Decide the profiles

1. Name the audiences, native variants and distribution destinations. Development,
   preview and production are useful starting names, not a required profile count.
2. Separate iOS simulator and device requirements. Internal distribution is not
   TestFlight. Let the official schema validate platform options.
3. Choose distinct application identifiers when variants must coexist. Confirm
   backend, account and data isolation separately; signing does not isolate data.
4. Select each profile's EAS `environment` and update `channel` explicitly when
   those services are used. A profile name does not bind either automatically.
5. Choose credential ownership and version management for the actual store flow.
   `autoIncrement` is an option, not a universal requirement. Verify signing and
   submission through their own tools and authorized build evidence.

A development build supports native modules absent from Expo Go. Expo Router
itself works in Expo Go; routing does not require `developmentClient: true`.
See `void-expo-router-pattern` for navigation and `void-expo-config-plugins`
for the binary's native configuration.

## Keep environment values in the right place

Treat committed profile `env` values as public configuration. `EXPO_PUBLIC_*`
values used by client code are bundled; not every build variable is automatically
bundled. Never embed confidential values in app config, `extra`, assets or client code.

Use [EAS environment variables](https://docs.expo.dev/eas/environment-variables/)
for build credentials, with the appropriate environment and visibility.
The current CLI uses `eas env:set`; do not copy the retired `secret:create` recipe.
Secret visibility does not protect a value that the build embeds in the app.
Keep build and update environments consistent. Secret variables are unavailable
outside Expo servers; local builds need separately supplied local values.

## Check the actual file offline

This skill includes `scripts/validate-eas.mjs`. It loads `@expo/eas-json` from the
**target project**, not the skill directory or a global EAS CLI. The reference
version is **28.2.0**, declared and locked as a development dependency in this
harness's tests. Other versions are reported as loaded, not certified compatible.

If the project lacks that dependency, arrange its explicit adoption through the
project package manager and lockfile. This skill neither installs it nor registers
an automatic gate. Once it is available, run the script from this skill directory:

```sh
node scripts/validate-eas.mjs /absolute/path/to/expo-project
```

The argument is the directory containing the real `eas.json`. The command reads
without writing, validates the official schema, then resolves every declared build
profile for Android and iOS. It exits 0 on success and 1 on error. The summary
names the loaded package version and profile count; zero means no build profiles.
It preserves upstream diagnostics, which may contain input excerpts; keep them local.

A passing result proves syntax/schema acceptance and build-profile resolution only.
It does not resolve submit-profile inheritance, evaluate dynamic app config, inspect
credentials, check remote channels, compile a binary or establish native compatibility.
A local build also does not guarantee a cloud build: tools, cache and secret
availability differ. Use [local-build limits](https://docs.expo.dev/build-reference/local-builds/)
to decide which authorized build evidence is still needed.

## Return useful evidence

Report the file checked, package version, profile count and exit status. Distinguish
those observations from outstanding signing, device and cloud checks. Keep variants,
environments and channels explicit for the release owner. `void-ota-update-strategy`
owns update compatibility, isolated previews, promotion and recovery.
