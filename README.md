# void-machine

[![npm](https://img.shields.io/npm/v/voidmachine?color=0b7285&label=voidmachine)](https://www.npmjs.com/package/voidmachine)
[![ci](https://github.com/voidcorp-core/void-machine/actions/workflows/ci.yml/badge.svg)](https://github.com/voidcorp-core/void-machine/actions/workflows/ci.yml)
[![provenance](https://img.shields.io/badge/npm-provenance%20signed-0b7285)](https://www.npmjs.com/package/voidmachine)
[![license](https://img.shields.io/badge/license-MIT-0b7285)](./LICENSE)

Void Machine installs engineering instructions, skills, native agents and tool
hooks for **Claude Code and Codex**. The npm package carries the runtime assets;
a normal project install does not need the Claude marketplace. The shipped core
is opinionated toward TypeScript and web development; packs specialize that guidance.

Machine's architectural vocation is to be **Void Cortex's execution system**.
The product available today is a development harness that also works directly
with a human. Cortex owns intent, durable personal context, authorization and
final acceptance; Machine executes within that mandate. This does not claim a
general-purpose Cortex integration. See [vocation and boundaries](docs/MACHINE-VOCATION.md).

## Start in your project

You need **Node.js meeting the [CLI engine requirement](packages/cli/package.json)**
and npm/npx. The [CLI setup guide](packages/cli/README.md#quick-start) states the
exact minimum. Install and configure Claude Code or Codex separately to use the
harness with that runtime. Git is needed for repository-aware workflows and checks.
The CLI does not supply a model account.

```sh
cd my-project
npx voidmachine init --runtime both --no-interactive
npx voidmachine doctor
```

Choose `--runtime claude`, `--runtime codex`, or `--runtime both` explicitly.
Without that option, `init` uses existing project footprints, or both runtimes
when none are detected. Omit `--no-interactive` for the setup prompts.

The default `--source local` uses assets bundled in the CLI. Downloading the npm
package can require network access; once available, local installation does not
fetch a marketplace or require GitHub authentication. The harness is MIT-licensed
and needs no VoidCorp account or API key. Runtime services have their own requirements.

Add stack conventions during setup or later:

```sh
npx voidmachine init --runtime both --pack nextjs --pack monorepo --no-interactive
npx voidmachine add react
npx voidmachine remove react
```

Available packs: `nextjs`, `monorepo`, `react`, `server`, `pwa`, `mobile`.
`init` also detects stack candidates. `list` shows the available packs and detection.
The bundled `dist/core-assets/data/stack-catalog.json` lists core and pack skills
with their runtime support and pack detection signals. Read it as JSON without
running the CLI. This catalogue proposes available guidance; it activates nothing.
See [catalogue ownership](docs/ARCHITECTURE.md#portable-stack-catalogue).

Upgrading an existing project? Read the [complete-release migration notes](packages/cli/README.md#migration-notes)
for compatibility changes and removed interfaces.

## What gets installed

| Surface | Claude Code | Codex |
|---|---|---|
| Common instructions | `AGENTS.md`, imported by `CLAUDE.md` | `AGENTS.md` |
| Skills | `.claude/skills/` | `.agents/skills/` |
| Native agents | `.claude/agents/` | `.codex/agents/` |
| Hook configuration | `.claude/settings.json` | `.codex/hooks.json` |

Both runtimes use the packaged Node hook runner under `.void/hooks/` and the
published doctrine at `.void/PHILOSOPHY.md`. Your own rules live separately in
`.void/PROJECT-DOCTRINE.md`. `.void/config.json` holds project configuration,
including packs, commands, paths and testing modes.

The committed `.void/install-manifest.json` records the installed version and
file hashes. The local `.void/machine/receipts/install-v1.json` records installation
ownership. Commit the manifest and project configuration; the installer maintains
local Git excludes for generated assets. A fresh clone can restore them with
`hydrate` using the exact CLI version named in its manifest.

**Generated assets are not customization files.** Update and repair can restore
previously owned skills, agents and hooks from the package, including local edits.
Keep private skills under distinct names and project rules in project doctrine.
Shared configuration is merged, and text outside managed instruction blocks is
preserved. Existing unowned files can be withheld from installation or reported
as conflicts; inspect those reports rather than using `--force` to hide them.
See [installation ownership](docs/ARCHITECTURE.md#naming-what-the-harness-owns-in-a-shared-directory).

## Use the skills and agents

Restart or reload your runtime after installation so it discovers the new files,
and follow its project trust requirements, including Codex's `.codex/` layer.
For an explicit workflow, invoke the skill in the runtime conversation:

| Task | Claude Code, local install | Codex |
|---|---|---|
| Implement a bounded change | `/void-implement` | `$void-implement` |
| Investigate a failure | `/void-debug` | `$void-debug` |
| Verify the result | `/void-verify` | `$void-verify` |
| Save session context | `/void-checkpoint` | `$void-checkpoint` |

Native skill discovery can select relevant guidance from its description;
selection depends on the runtime and task, not a guarantee of automatic invocation.
Skills guide reasoning and work. Hooks enforce the specific rules they implement
when the runtime invokes them, such as protected-file, secret-content and dangerous
shell-command checks. They do not prove that the implementation is correct.

The catalogue in this checkout contains the following definitions. These are source
totals, not the inventory of an installed release or a promise that every item runs:

| | Count | Role |
|---|---|---|
| Core skills | 36 | Workflows and engineering standards |
| Stack pack skills | 22 | Guidance across all available packs |
| Hooks | 7 | Core public shell entrypoints; not seven wired runtime hooks |
| Agents | 17 | Compiled agent definitions |
| Specialists | 15 | Structured specialist contracts, not additional agent counts |

Counts come from `packages/core/src/skills`, pack `src/skills`, public core
`src/hooks/*.sh`, core `dist/agents` and `src/specialists`. Private libraries and
bundles are excluded from the shell count. Runtime manifests define active wiring.

Native agents include `doctrine-critic`, `solution-architect`, `security-engineer`
and `test-qa-engineer`. Their scopes and runtime capabilities differ; an installed
agent definition does not by itself prove a fresh independent invocation.
See the [workflow guide](docs/CHEATSHEET.md) and [runtime details](docs/CODEX.md).

## Update, restore or repair

A bundled `npx voidmachine update` uses the assets of the CLI that actually runs;
it does not upgrade that executable. Select a newer CLI explicitly to upgrade:

```sh
npx --yes voidmachine@latest update
npx --yes voidmachine@latest doctor
```

For a controlled rollout, replace `latest` with the same exact released version
for every operation. Review the migration note before changing versions.

To restore the version already recorded by a cloned project's manifest, replace
`<manifest-version>` below with its `version` value:

```sh
npx --yes voidmachine@<manifest-version> hydrate
```

`hydrate` writes files and verifies the result. It refuses a CLI/manifest version
mismatch; even its legacy `--verify-only` option performs materialization.

To add a runtime or repair its missing owned assets and wiring, use the same CLI
version as the installed project, substituting it for `<installed-version>`:

```sh
npx voidmachine runtime list
npx --yes voidmachine@<installed-version> runtime add codex
npx --yes voidmachine@<installed-version> doctor
```

Use `runtime add claude` for Claude Code. The selected runtime is refreshed even
if already detected; common instructions are refreshed too. Run `doctor` afterward.
`doctor` itself does not repair files, and `runtime add` has no force option.

These examples target consumer projects. This source repository has a separate
canonical-doctrine boundary: `update` preserves it automatically; explicit
`hydrate` needs `--preserve-doctrine`. Maintainers should use the
[source self-host workflow](docs/CONTRIBUTING.md) to validate working sources.

## Understand the diagnostics

```sh
npx voidmachine status
npx voidmachine doctor
npx voidmachine check
```

- **`status`** reports the installed version and runtime facts: `installed`,
  `wired`, `fired`, `observed`. Missing evidence stays `unknown`. It writes a current
  `.void/machine/status.json` snapshot, not a usage score or history. Its npm
  freshness notice is advisory and can be unknown when the registry is unreachable.
- **`doctor`** checks the local published installation, file integrity and runtime
  wiring, including an isolated installed-hook probe. It does not check remote
  freshness or certify a whole agent session. Optional native capabilities can
  be unavailable or degraded. `--no-remote` is a compatibility no-op.
- **`check`** compares available versions for the installed channel. For bundled
  installs, the receipt or manifest supplies the installed version, not config
  ranges. `check --doctrine` explicitly compares marketplace doctrine.

Doctor and bundled installation also report owned scripts exposed to Biome or
Knip; they do not edit the project's analyzer configuration. Local hook coverage
depends on actual runtime wiring and invocation. Keep runtime permissions,
sandboxes, project tests and CI checks in place.

## Session continuity and delegated work

`void-checkpoint` saves useful session residue when requested. Session startup
reads checkpoint and Git observations. There is no continuous context tracker,
automatic checkpoint writer or end-of-session usage audit.

Missions and native worker journals retain execution and review evidence under
`installRoot/.void/machine/`. The checkpoint stays under `workRoot/.void/machine/`;
see [installation and work roots](docs/ARCHITECTURE.md#two-roots-the-work-tree-and-the-installation).
[Mission policies](docs/POLICIES.md) describe their scope. The in-session
`void-autopilot` workflow requires an explicit config declaration and native
progress scope; installing the harness grants no autonomous merge or deployment
permission. See [autopilot authority](docs/AUTOPILOT-AUTHORITY.md).

## CI and distribution

Installation does not add GitHub workflows or change branch protection. A project
can explicitly adopt the reusable enforcement workflow alongside its own tests.
Keep existing caller job names and branch filters when integrating it.

<details>
<summary>Example caller: .github/workflows/void-enforce.yml</summary>

```yaml
name: void-enforce
on:
  pull_request:
    types: [opened, synchronize, reopened, edited, ready_for_review, converted_to_draft]
  merge_group:
    types: [checks_requested]
permissions:
  contents: read
concurrency:
  group: ${{ github.workflow }}-${{ github.event_name }}-${{ github.event.pull_request.number || github.run_id }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
jobs:
  enforce:
    uses: voidcorp-core/void-machine/.github/workflows/enforce.yml@<full-sha>
```

Replace `<full-sha>` with a reviewed immutable version containing the admission
behavior below. The placeholder is not an executable version pin. Keep concurrency
in the caller only: the reusable workflow inherits the caller's `github.workflow`,
so duplicating its group in the callee can cancel its own invocation.

A draft stops inside the required `enforce` job with `CI_DEFERRED_DRAFT` before
setup and floor execution. This means preparation is deferred, not that tests
failed or passed; agents continue focused local work rather than retrying it.
Marking the same head ready runs the complete floor, and `merge_group` proves the
queued integration. Only obsolete PR runs share cancellation groups; queue runs
remain distinct. Do not replace admission with a skipped required job.

The floor checks protected paths, secret content, TDD and boundaries through the
portable Node bundle, failing closed on missing dependencies or an unresolved
base. It complements your existing quality workflow. Keep the project's package
manager, lockfile and Node version owner when adopting the installed `void-verify`
[quality example](packages/core/src/skills/void-verify/references/ci-feedback.md).
For Bun projects, the optional [dependency audit](docs/DEPENDENCY-AUDIT.md) keeps
required candidate checks and periodic advisory surveillance independent of quality.
Do not install Bun just to add this example to an npm or pnpm project.

Adoption is explicit: neither installation nor update overwrites your workflows
or changes branch protection. The pinned floor protects implementation identity,
not invocation: a removable caller or an unrequired check can still omit it. Inspect
the actual caller protection and required names before claiming enforced coverage.
Add project-specific quality jobs separately while keeping the versioned floor intact.
GitHub-hosted runner usage for this public reusable workflow is billed to the
caller, including a private caller; reuse does not transfer billing to this repo.
See GitHub's [reusable workflow contract](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations).
Measure elapsed feedback time and summed job-minutes separately; this example
makes no claim about a consumer's invoice savings.

</details>

The npm release workflow uses Trusted Publishing and provenance attestations.
See [release verification](docs/RELEASING.md) for the artifact and registry checks.
The Claude marketplace remains an explicit secondary channel through
`init --source marketplace`; it requires marketplace access. Use Claude Code's
native plugin discovery to find the installed plugin's skill invocation names.

## Contributing and philosophy

Read [CONTRIBUTING](docs/CONTRIBUTING.md) for prerequisites and validation,
[ARCHITECTURE](docs/ARCHITECTURE.md) for boundaries, and the
[philosophy](packages/core/src/PHILOSOPHY.md) for the reasoning behind safety,
performance and developer experience.

```sh
pnpm install
pnpm verify
```

Changes to product sources do not activate them in this repository's installed
harness. Maintainers validate sources through the isolated self-host path and
update the published installation separately.

## License

[MIT](LICENSE). Built at VoidCorp by Folpe, released for anyone.
