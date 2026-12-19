---
name: void-ota-update-strategy
description: Decide whether an Expo change can ship through EAS Update. Choose runtime compatibility, isolated previews, promotion and recovery with evidence from the intended native build.
---

# OTA update strategy

Use when changing an Expo app already distributed to users. Read the installed
Expo SDK, `expo-updates`, EAS CLI and the project's release policy first.
The [Updates reference](https://docs.expo.dev/versions/latest/sdk/updates/)
owns supported configuration and APIs; match it to the installed SDK.

## Establish compatibility

1. Identify the target platform, native build, runtime version and update channel.
   Compare the change with the native capabilities actually embedded in that build.
2. Use EAS Update only when JavaScript and assets remain compatible. A config
   string can affect native behavior; an unchanged plugin list is not proof.
3. Build a new binary for changed native modules, permissions or native resources.
   Store-distributed apps then follow their authorized store release process.
4. Choose a runtime policy deliberately. `fingerprint` tracks inputs that may
   affect native compatibility; review its inputs and accept additional builds.
   `appVersion` and `nativeVersion` remain supported. They require a versioning
   discipline that separates incompatible binaries. A custom runtime also needs
   an explicit owner. Check the installed SDK before using another policy.

Matching runtime versions are a selection condition, not independent evidence that
the code is compatible. Reusing an unchanged runtime after a native change can
admit a broken update. A different runtime prevents that build from selecting it.
See [runtime versions](https://docs.expo.dev/eas-update/runtime-versions/).

## Preview without moving production

Builds use channels; channels route to update branches. Names need not match.
Inspect the actual mapping and the build's runtime before choosing a destination.
Do not assume the default mapping still holds.

Use a separate preview channel and branch, with a release-like build of the
intended runtime. Keep backend and environment values consistent with that test.
Do not repoint the production channel to an experimental branch for testing:
that changes delivery for compatible production users. The [preview guide](https://docs.expo.dev/eas-update/preview/)
also covers development builds and explicit per-device previews.

## Promote with a recovery path

1. Record the tested update group, runtime, platforms, environment and destination.
   Exercise cold launch, cached launch, offline launch and the changed behavior
   on the intended native build. Check the update ID actually running.
2. Choose when to check, download and apply updates. Use the supported top-level
   `updates` configuration. Background download can mean a later launch applies
   the update; publishing does not prove that a device has installed it.
3. If the app initiates a reload, preserve user work and explain the interruption.
   Handle network failure without blocking normal launch; `void-async-safety`
   owns bounded async operations.
4. Obtain the release owner's authorization before publishing, changing channel
   mappings or promoting to production. Consider a gradual rollout and define
   the error threshold that stops it.
5. Preserve a known-good compatible update and a tested recovery procedure.
   The [rollback guide](https://docs.expo.dev/eas-update/rollbacks/) covers returning
   to a previous update or the embedded update. Check local data compatibility
   before rollback; restoring JavaScript does not undo persisted migrations.

EAS CLI supports deleting updates, but deletion alone does not restore code already
cached on devices. Repointing a channel also affects all compatible users on it.
Choose recovery from observed device state, not from an assumed instant rollout.

## Return useful evidence

Report the tested binary/runtime, running update ID, authorized destination and
recovery choice. Use the project's logger or QA screen for update metadata;
`void-observability` owns diagnostic handling. Label untested device behavior.

`void-eas-build-profile` owns build variants and its offline `eas.json` check.
That check cannot prove native compatibility, remote mapping, publication or
recovery. `void-expo-config-plugins` owns native configuration changes.
