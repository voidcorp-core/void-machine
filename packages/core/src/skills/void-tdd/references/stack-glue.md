# void-tdd — stack glue

Load when you need the project's test commands, file conventions, or the rules for a schema
contract or a UI change.

## Commands (read from `.void/config.json`)

- Unit: `<config.commands.testUnit>` (e.g. `bunx vitest run`, `pnpm vitest`, `npm test`)
- E2E: `<config.commands.testE2e>` (e.g. `bunx playwright test`)
- Mutation: `<config.commands.mutation>` (e.g. `bunx stryker run`) — absent when no mutation runner is detected
- Watch: `<config.commands.testWatch>` (e.g. `bunx vitest --watch`)

Explicit project requirements take precedence over these defaults.

## Conventions

- Test files: `Name.test.ts` co-located with the source file
- Real-I/O integration tests: `Name.integration.test.ts`
- E2E Playwright: `<config.paths.e2e>` (e.g. `apps/*/tests/e2e/*.spec.ts`)

The skill body and `test-technique.md` own the technique catalog (isolated setup, readable
fixtures, behavior-first naming, reviewed snapshots).

## Schema contracts at trust boundaries

If you touch a schema in `<config.paths.contracts>` (Zod schemas at trust boundaries):

1. RED: add a `parse()` case that should fail (invalid data) or succeed (valid data).
2. GREEN: modify the schema.
3. Verify: every downstream call site that consumes this type compiles AND passes its tests.

The contract is the single source of truth, never redefined in tests.

## Frontend behavior (strict)

For a UI change, RED lives at the smallest observable surface: component, hook, store,
accessibility contract, or rendered state. Cover every applicable loading/empty/error/success/partial
state named by the pre-build experience brief. An interactive control needs a role-first keyboard
regression test before any E2E proof; E2E may confirm the journey but cannot be the first place a
keyboard bug is caught. Record passing test evidence against the current diff hash so a later UI
edit invalidates the proof instead of inheriting green.

## Mocking the DB or Server Actions

Mocking them to make a test pass breaks at the next refactor without protecting anything. Prefer
integration tests (pglite / dev DB branch) or invoking the action directly. Full anti-mock-business
rationale: the skill body, "A test worth having".
