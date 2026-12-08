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

The repository delegates resolved import checks to **dependency-cruiser
18.9.0** (release-age correction below), an exact root development dependency. No graph engine, custom DSL,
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


## Release-age correction, 2026-12-09

PR #636 failed the real CI supply-chain check: 18.9.1 was under pnpm's default
1,440-minute minimum age. The earlier in-place check and archive install reused
pnpm's cached verification; neither established fresh policy acceptance.

pnpm 12.23.0 owns this cache at `cacheDir/lockfile-verified.jsonl`, independently
of `storeDir`. Its content-hash index recognizes copies of the same lockfile.
The observed entry, recorded during the initial addition, stated 1,440 minutes
and an empty exclusion list even though that addition emitted an automatic age
exemption. Removing the exemption therefore left a reusable recorded verdict.
The [cache implementation](https://github.com/pnpm/pnpm/blob/v12.23.0/pnpm/crates/lockfile-verification/src/cache.rs)
and [post-resolution recorder](https://github.com/pnpm/pnpm/blob/v12.23.0/pnpm/crates/lockfile-verification/src/record_lockfile_verified.rs)
explain the reuse. A clean store alone does not isolate this result cache.

The corrected exact pin is **18.9.0**, published on 2026-11-22 at
18:02:21.890 UTC. It was the latest stable version already older than one day.
For 18.9.1, the failed verifier reported 2026-12-08 17:59:47 UTC; the directly
retrieved npm metadata reported 19:19:22.343 UTC. Both observations are retained;
both dates failed the age requirement at validation time.

The official [18.9.0 to 18.9.1 comparison](https://github.com/sverweij/dependency-cruiser/compare/v18.9.0...v18.9.1)
contains graph-performance work and dependency updates. Rules, options and CLI
documentation are byte-identical between those tags; the TypeScript facade,
reporter contract and supported compiler range are unchanged. The installed
18.9.0 still loads wrapper 6.0.2 and classic API 6.0.3. Package compilers stay 7.0.2.

Normal targeted resolution selects enhanced-resolve **5.27.0** and ignore
**7.0.16**, matching 18.9.0's exact upstream constraints. No override pins them.
ignore 7.0.17 only changes cache lookup performance. The enhanced-resolve
[5.27.1/5.27.2 fixes](https://github.com/webpack/enhanced-resolve/blob/v5.27.2/CHANGELOG.md)
cover nested relative symlinks, growing alias cycles, malformed inputs, deep
callback chains, PnP/yield and cache handling. The adopted synchronous resolver
uses the separate tsconfig-paths-webpack-plugin; those special topologies and
options are absent from this repository's checked imports. This is bounded
compatibility evidence, not a claim that the older resolver has no limitations.
All 557 modules and 2,515 resolved edges match the 18.9.1 graph, including target,
dependency type, resolution status and followability. The 15 boundary fixtures
and verify tests pass: 94 tests across eight files. No configuration is weakened.

`pnpm add` tried to validate the old 18.9.1 entry before replacing it and failed.
The documented [targeted update](https://github.com/pnpm/pnpm/blob/v12.23.0/pnpm/docs/cli/update.md)
`pnpm update --workspace-root dependency-cruiser@18.9.0` replaced only that direct
entry and its two changed transitives under the original policy. No lockfile
hand-edit, policy exception or shared-cache deletion was used.

Independent acceptance then used normal `pnpm install --frozen-lockfile` with
fresh node_modules, `--store-dir`, `--config.cacheDir` and `--state-dir`, each
pointing at an empty task-owned temporary directory. These are documented pnpm
[store](https://github.com/pnpm/pnpm/blob/v12.23.0/pnpm/docs/settings/store.md),
[cache/state](https://github.com/pnpm/pnpm/blob/v12.23.0/pnpm/docs/settings/other.md)
and [configuration](https://github.com/pnpm/pnpm/blob/v12.23.0/pnpm/docs/pnpm-cli.md)
options. It verified **449/449 entries in 1.3 seconds**, downloaded all **345**
packages, ran the permitted esbuild lifecycle and returned zero in 3.06 seconds.
The old lock failed the same independent check. Workspace policy stayed identical.
A real 18.9.0 graph pass took 0.73 seconds locally; this is not a CI budget.

## P3.2b guidance, 2026-12-09

The skill retains workspace import judgment and distinguishes manifest checks
from resolved graph checks. P3.2a's configuration, command and CI ownership remain
unchanged. The reduced text names source/dist and condition limits, and explicitly
states that neither control is installed in consumers by this pack.
The former service-package reference now routes to void-package-extraction.
Core retains port design; project architecture retains allowed directions.
The historical hook and universal-layout claims above are superseded, not copied
into another module. No graph probe is rerun to justify this editorial reduction.
