---
name: void-expo-config-plugins
description: Choose ownership of Expo native projects, compatible config plugins and native modules. Use SDK types, config resolution and bounded introspection; distinguish these checks from native build evidence.
---

# Expo configuration and plugins

Use when changing an Expo app's configuration or native capabilities. Read the
project's resolved SDK and plugin versions first. Official SDK documentation owns
field syntax and plugin options; this skill owns the decisions around them.

## Choose who owns the native project

1. Establish whether `ios/` and `android/` are maintained directly or generated
   through Continuous Native Generation. Preserve the project's existing choice.
2. With generated projects, keep durable changes in app config, plugins or modules.
   With directly maintained projects, preserve native edits and use their build flow.
3. Prefer a compatible existing library for the capability. A config plugin
   configures native files; an Expo Module can expose new Swift/Kotlin behavior.
   A module can also need a plugin. Write custom code only for the missing part.
4. Check each plugin's supported SDK, options and composition with other plugins.
   Identify the expected native change before choosing its verification.

[Prebuild is optional](https://docs.expo.dev/workflow/continuous-native-generation/).
EAS Build does not run it automatically when native directories are present.
`prebuild --clean` deletes native directories before regeneration. Never use it
as a harmless validation command or overwrite directly maintained native work.

## Preserve configuration intent

1. Choose static configuration unless computed values are needed. `app.json` and
   dynamic config can coexist: a dynamic function receives the static config.
   Preserve the fields it should extend; its returned object is the final config,
   not a general automatic merge. Dynamic config cannot return a Promise.
2. For TypeScript config, use `ExpoConfig` and `ConfigContext` from `expo/config`
   in the installed SDK. Check the actual result through a type annotation or
   `satisfies`; a cast does not validate it. Use `expo/config-plugins` for plugin APIs.
3. Evaluate the intended environments separately. Confirm identifiers, endpoints
   and native effects. Keep confidential values out of public app config and `extra`.
   Public-config filtering is not secret detection.

The [configuration guide](https://docs.expo.dev/workflow/configuration/) owns
resolution rules. Types catch statically checked field errors, but plugin options
can be permissive. Neither types nor resolution fully validate arbitrary JSON
or every plugin's contract.

## Match the check to the claim

1. Use the project's installed Expo CLI to resolve config in each relevant
   environment: `npx expo config --json`. Inspect the composed result and plugin
   resolution. A successful command does not prove all values are valid.
2. For supported static mods, inspect `npx expo config --type introspect --json`
   and compare the expected native values. [Introspection](https://docs.expo.dev/config-plugins/development-and-debugging/#introspection)
   covers only some mods; it does not prove a native build. Configuration and
   plugins execute code, so introspection is not a sandbox.
3. For effects introspection cannot show, use the project's native build and
   relevant device checks. Retain tests for custom plugin behavior and composition.
4. Report SDK/plugin versions, environments, observed changes and missing proof.
   Keep output local when it contains sensitive configuration.

These are checks in an existing Expo project, not a harness-installed validator.
This skill installs no dependency and activates no consumer gate.
`void-eas-build-profile` owns build profiles; `void-ota-update-strategy` owns
native compatibility and update delivery; `void-expo-router-pattern` owns navigation.
