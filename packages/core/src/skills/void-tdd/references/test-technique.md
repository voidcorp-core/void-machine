# Test technique

Conditional material of `void-tdd`. Read the section the change touches.

## Server and client import boundaries

Test runtime-independent logic directly. When a framework marker blocks a unit test at import,
inspect the actual import chain and installed versions before changing the existing test config.
For Vitest, limit `test.alias` to the offending marker and affected test project; an empty module
can stand in for that marker. Do not prescribe global aliases for both `server-only` and
`client-only`. React's conditional exports are asymmetric: `server-only` throws by default and
is empty under `react-server`; `client-only` throws under `react-server`.

Vitest merges test aliases with `resolve.alias`, but does not alias `require` calls. Externalized
dependencies have different resolution limits; check the installed runner's documentation.
Keep this substitution confined to unit tests. It neither supplies framework APIs nor proves
server/client isolation. Verify that boundary separately with the real framework build, without
test aliases: a forbidden client import must fail and the valid import path must pass.
A green unit test or a text search for a marker cannot establish those build outcomes.

## Isolation and readable data

Keep scenario-relevant data near the assertion. Local setup or simple factories often read best;
shared `beforeEach` preparation is fine when each test gets fresh or reset state. Avoid mutable
suite variables in concurrent tests. Extract bulky or reused fixtures when it helps clarity,
without a line threshold, compulsory directory or configurable factory for every fixture.

Short deterministic readable snapshots can clarify stable observable outputs. Review every
snapshot update; never regenerate blindly. Prefer targeted assertions for logic and interactions.
Honor explicit consumer policies without a universal directory whitelist or special approval.

## Useful test output

Unhandled errors/rejections, leaked resources, failed required assertions and sensitive-data
exposure invalidate evidence. The project logger remains mandatory in application code. Inspect
warnings for consequences; expected diagnostics and unrelated deprecations do not universally fail
a suite. Do not install a blanket console-failure handler or silence output to manufacture green.

Temporary focusing or exclusion is allowed during work. Before accepting evidence, run the
project's configured focused/skipped-test validation (in this harness repository, Biome
`noFocusedTests` and `noSkippedTests` are errors). Report conditional exclusions and todos honestly; a focused run is
not evidence for the entire applicable suite.

## Release E2E proves the shipped artifact

Release proof exercises the immutable deployable artifact, not a development compiler. Keep build
readiness (the process started and became healthy) separate from application assertions, so a slow
compile cannot consume the assertion budget or hide a failed startup.

Fixtures use the lowest faithful boundary that preserves the behavior under test. Establishing an
authenticated precondition may use a server/API boundary; the authentication UI remains an E2E
subject when authentication itself is the behavior being proved.

External state is namespaced per run/worker and cleanup is idempotent and bounded, including after
interruption. Browser storage state is sensitive ephemeral output and belongs under the test output
directory, never in source control.

Test-only security overrides are typed, bounded, and paired with independent proof of production
defaults and denial behavior. A malformed or out-of-range override falls back to safe production
defaults. No retry-on-failure, quarantine, skip, or assertion-timeout inflation is a flake fix.
