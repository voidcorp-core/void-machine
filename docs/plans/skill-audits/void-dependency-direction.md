---
skill: dependency-direction
pack: harness-monorepo
status: shipped
strategy: native
target_loc: 250
audit_date: 2026-06-01
---

# Audit: harness-monorepo:dependency-direction

**Need.** `@repo/*` import rules are documented in the `01-monorepo-layout.md` module but stated abstractly. When a hook violation fires, devs need a concrete "how do I fix this?" with examples. This skill ships those examples.

**Wins.** Worked example of "billing wants the user" with the wrong way + the port/adapter fix. Type-only sharing trap (importing `User` type still couples). Explicit "do not import from another app" rule with no exception path.

**Loses to.** Single-app projects (no `@repo/*` boundaries). Greenfield projects without code to refactor yet.

**Composes with.** `harness:hexagonal-architecture` (doctrine for ports). `boundary-direction-check` hook from core (mechanical enforcement). `harness-monorepo:package-extraction` (most violations come from premature extraction). `harness-monorepo:service-package` (5+5 layout owns its types).

**Why not in core.** Core's `hexagonal-architecture` is generic ports/adapters doctrine. This skill is the monorepo-specific concretization, with `@repo/*` naming and worked examples a single-app project doesn't need.


## P3.2a standard control, 2026-12-08

The repository now delegates resolved import checks to **dependency-cruiser
18.9.1**, an exact root development dependency. No graph engine, custom DSL,
consumer installation or Turbo dependency is added. The four monorepo skills
remain unchanged here; their judgment and consolidation belong to P3.2b.

`pnpm boundaries:check` uses native configuration and the `err-long` reporter.
Both `verify` and the existing CI validation run it after the real build.
The [architecture scope](../../ARCHITECTURE.md#standard-package-boundary-check)
owns roots, covered packages, exported entrypoints and limitations. Biome owns
manifest dependency declarations; dependency-cruiser does not duplicate that rule.
The previously observed runtime cycles remain observations, not a new global gate.

Behavioral fixtures execute the installed command with the adopted configuration
and real package export manifests. They accept public roots/subpaths, the exported
hook source and same-package imports; they reject relative/alias direction
violations, private source/compiled targets, unexported specifiers and absent dist.
The verify process test proves a boundary failure occurs after build and prevents
downstream checks. Fixtures use small modules to isolate resolution, not copies of
the tool's implementation. The actual repository command also resolves Next.js's
real `/result` consumer against its built export.

The three lifecycle/style/session integration tests moved from core hooks to CLI
installation tests. Only their adapter import paths changed; every assertion and
scenario remains. No test exclusion makes the graph green.

Official documentation read for v18.9.1 before configuring the tool:
[rules](https://github.com/sverweij/dependency-cruiser/blob/v18.9.1/doc/rules-reference.md),
[options](https://github.com/sverweij/dependency-cruiser/blob/v18.9.1/doc/options-reference.md),
[CLI/reporters](https://github.com/sverweij/dependency-cruiser/blob/v18.9.1/doc/cli.md).
The installed facade resolves the root `@typescript/typescript6` wrapper 6.0.2
to the classic TypeScript API 6.0.3. Product TypeScript 7.0.2 compilers are unchanged;
this is not a claim of dependency-cruiser compatibility with that native compiler.

Normal pnpm addition installed 33 packages in 701 ms. Its automatic temporary
`minimumReleaseAgeExclude` addition was removed; a normal frozen install then
passed with the original policy in 109 ms. No pnpm permission change remains.
One local repository pass took 0.81 seconds and reported 557 modules and 2,515
edges, with 213 MB maximum resident size. These are local observations, not a CI
budget or a published-artifact cost. The dependency is development-only.


## P3.2b guidance, 2026-12-09

The skill retains workspace import judgment and distinguishes manifest checks
from resolved graph checks. P3.2a's configuration, command and CI ownership remain
unchanged. The reduced text names source/dist and condition limits, and explicitly
states that neither control is installed in consumers by this pack.
The former service-package reference now routes to void-package-extraction.
Core retains port design; project architecture retains allowed directions.
The historical hook and universal-layout claims above are superseded, not copied
into another module. No graph probe is rerun to justify this editorial reduction.
