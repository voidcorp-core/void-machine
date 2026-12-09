---
skill: void-ota-update-strategy
pack: harness-mobile
status: shipped
strategy: distill
audit_date: 2026-12-08
---

# OTA strategy audit

P3.1a replaces the June 2026 release tutorial with a bounded compatibility and
promotion workflow. The original audit's universal fingerprint preference and
assumption that a native change is always silently skipped are superseded.
This unit executes no Expo publication, channel change or device update.

## Classification of the previous claims

| Previous group | Treatment | Current owner / proof |
| --- | --- | --- |
| JS-only change table and speed promises | Judgment retained; timing promises removed | Compare the change with the target binary. A config string can change native behavior. |
| Same plugins means config changes can ship OTA | False shortcut removed | Actual native compatibility remains app-specific evidence. |
| Branch/channel tutorial, assumed matching names | Factual correction | Inspect the real mapping; names do not establish it. [Deployment](https://docs.expo.dev/eas-update/deployment/) |
| Update arrives on next launch | Guarantee removed | Check/download/apply policy and device state determine adoption; publishing alone proves neither. |
| fingerprint modern; appVersion and sdkVersion legacy | Factual correction and judgment retained | [SDK 58 Updates](https://docs.expo.dev/versions/latest/sdk/updates/) supports fingerprint, appVersion and nativeVersion; custom runtime remains possible. Verify the project's SDK. |
| Native changes always create a new runtime or get skipped | False guarantee removed | Reusing an old runtime can admit incompatible code. Fingerprint tracks relevant inputs; a matching runtime is not an independent compatibility test. |
| updates under extra, partial option catalogue | Tutorial removed | Official SDK reference owns the supported top-level configuration and full enum. |
| Immediate reload snippet | Judgment retained | Preserve user work, handle network failure and test actual apply timing. Async-safety owns bounded operations. |
| No deletion exists; newest always wins | Factual correction | CLI supports deletion; cached devices still require recovery. [EAS CLI](https://docs.expo.dev/eas/cli/) 28.2.0 |
| Republish/repoint rollback recipes | Judgment retained | Choose known-good compatible or embedded update; validate persisted data before recovery. [Rollbacks](https://docs.expo.dev/eas-update/rollbacks/) |
| Repoint production to experimental to test | Dangerous procedure removed | Isolated preview channel and intended runtime. [Preview](https://docs.expo.dev/eas-update/preview/) |
| Native limitations and anti-pattern lists | Fused into decisions | Native binary changes require a rebuild; production actions require release authorization. No duplicate checklist. |
| update:list and console.log as verification | Evidence scope corrected | Observe the update actually running through project diagnostics and app behavior; remote listing cannot prove device adoption. |
| extra metadata required | Unsupported requirement removed | Existing SDK metadata and project diagnostics suffice; no mandatory extra field. |

## Mechanical controls versus judgment

The EAS skill's executable checks local schema acceptance and build-profile
resolution. No OTA paragraph was replaced with a fake test of prose. Native
compatibility, isolated previews, promotion, reload UX and recovery still require
project evidence and release decisions. Configuration acceptance proves none of
those outcomes. This unit deliberately adds no generic OTA gate or remote command.

## Provenance and adaptation

Read 2026-12-08: [Updates](https://docs.expo.dev/versions/latest/sdk/updates/)
reported SDK 58, `expo-updates` ~58.0.23. The official
[runtime versions](https://docs.expo.dev/eas-update/runtime-versions/),
[preview](https://docs.expo.dev/eas-update/preview/),
[deployment](https://docs.expo.dev/eas-update/deployment/) and
[rollbacks](https://docs.expo.dev/eas-update/rollbacks/) pages reported revision
2026-11-02. EAS CLI reference was 28.2.0, revision 2026-12-06. These mutable
references do not prove a consumer's installed version or device behavior.

The earlier audit recorded no precise URL. The new `.source` provides explicit
provenance and preserves the rationale: retain the decisions that protect native
compatibility and release boundaries; let official tools and docs own syntax.
