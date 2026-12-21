# Consumer toolchain compatibility

The harness's development dependencies are not the consumer's version policy.
Profiles describe engineering guidance. Technical adapters and consumer commands
prove separate capabilities. An applicable profile does not certify a compiler.

## Profile contract

Existing technology entries keep `minimumVersion` and `maximumVersionExclusive`.
An entry may instead use `versionIndependent: true` when its advice needs no
version-specific API or configuration option. Mixing this declaration with a
range is invalid. It bypasses only version applicability, never review expiry,
incomplete detection, required verification or adapter capability checks.

Unavailable advice outside the changed files is visible in the plan's reasons
and `sourceReviewRequired`, and in specialist context omissions. It is not
activated. If its precise required selector matches, degradation still blocks.
Required review remains owned by the existing profile/mission proof gate: update
reviewed advice through normal review, then restart the frozen mission. There
is no prose waiver or silent fallback.

## Audit of shipped profiles

| Profile | Classification and reason |
| --- | --- |
| base | No package dependency; general change discipline. |
| typescript | Independent: strictness, narrow types, input validation. |
| react | Independent: pure rendering, behavioral tests, accessible semantics. |
| node-server | Independent: trust boundaries and bounded resource lifetimes. |
| monorepo | Independent: ownership, dependency direction and test coverage. |
| pwa | Independent: explicit cache policy and offline behavior verification. |
| sql | Independent: migration safety, domain constraints and transactions. |
| nextjs | General ownership and source-verification principles; exact `next.config.*` advice is separated into bounded `nextjs-config`. |
| expo | General platform validation; exact app/EAS configuration advice is separated into bounded `expo-config`. |

Selectors use OR semantics; broad extensions or directory names must not be
added to the required configuration profiles. A package upgrade cannot be
certified by the profile alone: the consumer's mandatory build, typecheck,
audit and tests remain required and use its configured tooling.

## TypeScript 7 and existing consumers

TypeScript 7 can receive general mission guidance without an upper version bound.
The graph extractor still requires its supported classic compiler API. Microsoft
states that [TypeScript 7.0 ships without that API](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/).
The extractor must report lost capabilities; it must not substitute the harness's
compiler or claim a complete graph. No native API adapter is added by this change.

After publication, update the consumer through the normal `void-machine update`
path and start a new mission. Frozen old mission hashes cannot be overwritten.
A merge to develop alone neither publishes a release nor updates a consumer.

## Shared strict compiler baseline

The strict compiler preset no longer ships to consumers. It lived in the retired
`pack-monorepo` and moved to the repository root `tsconfig.strict.json`, an internal
build preset for hook-runner, mission-engine and `apps/make-pdf`. It enables
`erasableSyntaxOnly`, which needs
[TypeScript 5.8 or later](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html#the---erasablesyntaxonly-option).
A consumer that extended the pack preset copies the options it wants into its own
`tsconfig`. Prefer `as const` objects and explicit assignments over enums and
constructor parameter properties.

## Repository lint and consumer configuration

The repository activates Biome 2.4.16 `noEnum` and `useExhaustiveSwitchCases` as errors.
`test/verify/lint-validation.test.ts` invokes the installed linter against invalid and valid source fixtures.
These checks complement TypeScript; they do not prove every switch exhaustive.
In this version, `noEnum` excludes const and ambient enums, and the switch rule accepts a `default` clause.
A typed `never` check remains useful when every union member must have its own branch.

This configuration guards this repository through `pnpm lint` and CI.
It is not a consumer configuration installed by `init`; consumer setup must activate and verify its own tooling.
The 9.0 transition therefore keeps the skill until the replacement controls and remaining judgment are accounted for.

Sources: [Biome noEnum](https://biomejs.dev/linter/rules/no-enum/),
[Biome useExhaustiveSwitchCases](https://biomejs.dev/linter/rules/use-exhaustive-switch-cases/),
and the installed rule documentation (`biome explain <rule>`).
