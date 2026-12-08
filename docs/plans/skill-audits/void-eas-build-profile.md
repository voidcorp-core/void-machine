---
skill: void-eas-build-profile
pack: harness-mobile
status: shipped
strategy: distill
audit_date: 2026-12-08
---

# EAS build profile audit

P3.1a replaces the June 2026 option tutorial with decisions and an executable
check. The original audit promoted a fixed three-profile template, secrets via
`eas secret`, and a development-client prerequisite for Router. Those conclusions
are superseded. No consumer installation or automatic gate is claimed.

## Classification of the previous claims

| Previous group | Treatment | Current owner / proof |
| --- | --- | --- |
| Three profiles, limit of five, per-option table | Judgment retained; tutorial removed | Audiences, variants, simulator/device and distribution determine profiles. [Build configuration](https://docs.expo.dev/build/eas-json/) |
| Android `aab` enum; profile structure | Mechanical control replaces option prose | Public `@expo/eas-json` schema, then build resolver. CLI test rejects `aab` and accepts `app-bundle`. |
| Profile inheritance | Mechanical control added | Schema alone accepts missing parents/cycles; resolving every profile rejects them. |
| Router requires a development client | Factual correction | [Router SDK 58](https://docs.expo.dev/versions/latest/sdk/router/) includes Expo Go. Native modules absent from Expo Go still need a development build. |
| APP_VARIANT tutorial, identifiers and signing isolation | Judgment retained; incorrect guarantee removed | Coexisting identifiers and backend/data isolation are separate decisions. Signing does not prove isolation. |
| Every env value bundled; secrets can never reach the app | Factual correction | [Environment variables](https://docs.expo.dev/eas/environment-variables/): client values are public; secret visibility does not protect embedded content. |
| `secret:create`, credential sync and submit recipes | Tutorial removed | Official environment and signing/submission tools own commands. The skill names `env:set`, not an obsolete recipe. |
| autoIncrement required by stores | Judgment retained | Choose version management; schema acceptance does not prove store acceptance. |
| Profile names automatically equal channels | Factual correction | Explicit environment/channel choices; OTA skill owns release routing. |
| A successful local build guarantees cloud success | False guarantee removed | [Local-build limits](https://docs.expo.dev/build-reference/local-builds/): tool, cache and secret differences remain. |
| Verification as a local build | Split by evidence | Offline schema/resolver check first; signing, native build and cloud checks remain separate authorized actions. |

## Executable boundary and evidence

The delivered `scripts/validate-eas.mjs` accepts one project directory, reads its
real `eas.json`, and resolves `@expo/eas-json` relative to that project. It calls
`EasJsonAccessor.fromProjectPath`, `readAsync`, `getBuildProfileNamesAsync` and
`getBuildProfileAsync` for Android and iOS. It does not duplicate the schema,
install dependencies, load EAS CLI, evaluate application config or contact Expo.
Upstream errors remain useful, but may quote input; keep diagnostic output local.
The script does not resolve submit inheritance.

`test/cli/mobile-eas-validator.test.ts` exercises the executable, including both
runtime deliveries through the real installer. The target dependency is a link to
the locked real package in a temporary project. The installed skill lives outside
that project. The absent-target-dependency case proves there is no fallback to
this harness's copy. Valid inherited profiles, invalid Android/iOS options,
missing parent, cycle, malformed input, missing file, missing argument and zero
profiles have observable exit/output assertions. Invalid files retain their bytes.
No test treats words in a skill as evidence of behavior.

Observed TDD: 11 tests failed because the entrypoint did not exist, then 11 passed
with the implementation and assembled delivery. The earlier failed test import
before prerequisite builds was not counted as RED evidence. Logs stay in the
unit's local `.void/machine/` evidence, not in the distributed package.

## Dependency and compatibility cost

The root development manifest and pnpm lock pin **@expo/eas-json 28.2.0**. Its
public npm package declares Node >=20, MIT and EAS repository commit
`15f2b9573593adb258b2bb5a67d12bdb24d40ed4`. No runtime dependency is added to the
public CLI. The skill script is shipped; the upstream dependency is not bundled.
The consumer must explicitly adopt its dependency and run the check. P3.7/P6 own
later activation. The script reports the loaded version; versions other than
28.2.0 are not certified by these tests.

The preparation's isolated npm installation observed **83 packages** (82
transitive), 17,754,852 logical bytes and 23,328 KiB allocated. It reported three
deprecations: `inflight@1.0.6`, `glob@6.0.4`, `rimraf@2.4.5`. This is a material
cost for avoiding a parallel schema. The actual workspace addition reported
**77 added / 11 removed** package instances, with deduplication and new optional
`supports-color` peer contexts in the lock. These are different measurements,
not a claim that the consumer adds exactly 77 packages. No vulnerability audit or
cryptographic publisher-attestation verification is claimed.

## Provenance

Official EAS API and schema at **v28.2.0**, read 2026-12-08:
[index](https://raw.githubusercontent.com/expo/eas-cli/v28.2.0/packages/eas-json/src/index.ts),
[accessor](https://raw.githubusercontent.com/expo/eas-cli/v28.2.0/packages/eas-json/src/accessor.ts),
[utilities](https://raw.githubusercontent.com/expo/eas-cli/v28.2.0/packages/eas-json/src/utils.ts),
[resolver](https://raw.githubusercontent.com/expo/eas-cli/v28.2.0/packages/eas-json/src/build/resolver.ts),
[schema](https://raw.githubusercontent.com/expo/eas-cli/v28.2.0/packages/eas-json/src/build/schema.ts).
The linked build/environment/local-build docs reported revision 2026-11-02.
Router's mutable latest page reported SDK 58 and version ~58.0.34.
Those doc versions are reference context, not a consumer SDK upgrade or test.
Sources are distilled; no upstream implementation is vendored.


## Fresh-install correction

A dependent worktree's ordinary `pnpm install --frozen-lockfile` exposed
`ERR_PNPM_IGNORED_BUILDS` for `dtrace-provider@0.8.8`. The initial dependency
addition used `--ignore-scripts`, so its success did not prove a normal install.

`pnpm-workspace.yaml` now explicitly denies this optional native build with
`allowBuilds.dtrace-provider: false`. Existing `esbuild: true` stays unchanged;
strict dependency-build enforcement is not disabled. pnpm **12.23.0** documents
that a denied package build is not executed or restored from build cache:
[official build settings](https://raw.githubusercontent.com/pnpm/pnpm/v12.23.0/pnpm/docs/settings/build.md).

The installed `bunyan@1.8.15/package.json` declares this dependency optional.
The installed `dtrace-provider@0.8.8/dtrace-provider.js` supplies a no-op provider
when the native binding is absent, unless its upstream hard-require environment
option is explicitly set. Schema validation does not need native DTrace probes.
These are inspected upstream implementations, not copied replacement code.
