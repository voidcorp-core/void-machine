---
skill: void-expo-config-plugins
pack: harness-mobile
status: shipped
strategy: distill
audit_date: 2026-12-08
---

# Expo config plugins audit

P3.1b supersedes the June 2026 tutorial and its unsupported 80–95% coverage claims.
The retained skill handles native ownership and verification decisions. Official
SDK contracts own options. No harness runtime behavior or consumer activation changes.

## Classification of the previous claims

| Previous group | Treatment | Owner, evidence and limit |
| --- | --- | --- |
| Ejecting as a one-way door; never edit native files | Judgment retained, false blanket rule removed | Choose generated or directly maintained projects. [CNG](https://docs.expo.dev/workflow/continuous-native-generation/) makes Prebuild optional. |
| Module catalogue, 80–95% coverage and approximate plugin size | Reformulation removed | SDK and library documentation own capabilities. No measured total coverage existed. |
| Config plugin versus native module | Judgment retained | Configure native files versus expose native behavior; both can be needed. Prefer a compatible library before custom code. |
| Full app configs, local plugin example, module-generation command | Reformulation removed | Official SDK types, plugin APIs and guides own implementation. No replacement tutorial or executable example remains. |
| app.config.ts always; delete app.json | False rule removed; official mechanism referenced | Real getConfig 58.0.13 probes confirmed static config reaches a dynamic function. An independent dynamic object did not merge every static field. |
| TypeScript is typo-safe for all config and plugins | Guarantee narrowed to observed mechanism | ExpoConfig 58.0.3 rejected invalid orientation and absent slug. Arbitrary plugin options passed; JSON is not automatically typed. |
| Environment variants and extra | Judgment retained | Evaluate relevant environments; exclude confidential data from public config. Probe retained a fictitious extra value while filtering ios.config. Filtering is not secret detection. |
| Plugin order and automatic build/prebuild | Judgment retained, universal recipe removed | Read each plugin's composition contract. EAS does not automatically prebuild existing native directories. |
| prebuild --clean as verification | Dangerous recipe removed | It deletes native directories. Official introspection covers only supported static mods; build/device proof remains separate. |
| Composition links and native compatibility | Boundary retained | Build profiles and OTA keep their own skills. This skill does not certify a binary or update. |

## Reused executable evidence

Preparation used real **@expo/config 58.0.13**, **@expo/config-types 58.0.3** and
transitive **@expo/config-plugins 58.0.14**, with TypeScript **6.0.2** (`tsc6`).
Expo **58.1.1** supplied reference metadata only. The package archives matched
published npm integrity and installed file bytes. Publisher attestations were not verified.

The type probes accepted a valid configuration and rejected invalid orientation
and missing slug. Permissive plugin options passed. Resolution confirmed static
and dynamic composition, rejected a Promise and a missing plugin, but accepted
an invalid orientation in JSON. These counterexamples prohibit a claim of full
configuration or plugin validation. The probes were reused, not rerun.

The preparatory resolver installation cost 76 packages and 14,730,105 logical
bytes. The config-types package alone contains 46,014 bytes with no runtime
dependencies. P3.1b adds neither to the harness. In an existing application, use
`expo/config` and `expo/config-plugins` from its installed SDK to avoid version drift.

No CLI introspection, native build or device check ran. The inspected CLI source
uses a separate prebuild/mod pipeline for introspection; getConfig success cannot
stand in for that pipeline. Introspection itself is partial and executes project code.
The skill directs consumers to these existing controls without installing or activating them.

## Provenance and delivery

The adjacent `.source` records exact npm package URLs, official guides and their
revisions. Research dates from 2026-12-08; sdk-58 and latest documentation remain
mutable. Research versions are not an upgrade mandate for consumer applications.
Local preparation evidence is retained in the integration worktree's
`.void/machine/p3-mobile-config-probes` and `mobile-config-scope.md` handoff.
Those local files are not build inputs or distributed assets.

Only prose and its assembled copies change. Existing frontmatter, reference,
artifact and package checks verify delivery; they do not prove Expo behavior.
No fictitious RED test, word-presence test or demonstration app is added.
P3.7/P6 retain ownership of future stack-tool activation.
