# Architecture

## Product boundary

[Machine vocation](MACHINE-VOCATION.md) owns the Cortex/Machine responsibility
boundary and target mission-return contract. Cortex owns intent, durable personal
memory, priorities, authorization and final acceptance. Machine owns bounded
execution and its operational state. Development is its first specialty.
The topology below describes implementation, not a claim that a general Cortex
integration is delivered. `packages/core/` is the development harness's discipline;
`packages/void-machine/src/core/` holds the bounded generic mission primitives.

## Authored sources and assembled delivery

Product assets live under each package's `src`: core doctrine, skills, authored
agents such as `doctrine-critic`, specialist YAML, modules, hooks, policies and templates; pack skills,
plugin manifests, hooks, modules and shipped configs; CLI entrypoints in `src/bin`.
`packages/core/src/PHILOSOPHY.md` is the only authored universal doctrine.

Existing builders assemble `packages/core/dist` and `packages/packs/*/dist` as
complete marketplace plugin roots. Those static deliveries are tracked because a
marketplace clone runs no build. The CLI ships `dist/bin`, `dist/main.js` and
`dist/core-assets`; pack TypeScript exports remain under `dist`. Specialist agent
Markdown is compiled from canonical YAML into delivery, never authored twice.

Run `pnpm derive` explicitly after changing sources. `pnpm derive:check` compares
temporary expected assemblies before changing any tracked delivery, including
already-dirty artifacts, missing files and orphans. Run focused checks during work;
CI retains the structural floor. There is no repository pre-commit or auto-install
of Git hook configuration; personal Git hooks remain project-owner configuration.

Builds use versioned inputs and explicit built dependencies. Source self-host
compilation stays isolated. Source-repository init/update preservation reads only
the active installed published doctrine, never the working source philosophy.
The installed `.void/PHILOSOPHY.md` migrates transactionally, with common native
instructions in `AGENTS.md` and a thin `CLAUDE.md` import.

## Topology

```
void-machine/
├── packages/
│   ├── cli/                       # voidmachine
│   │   ├── src/commands/          # install, add, update, doctor, init
│   │   └── package.json
│   ├── core/                      # harness plugin (static assets, not an npm package)
│   │   ├── src/                   # authored assets: doctrine, skills, agents, YAML, hooks
│   │   └── dist/                  # complete tracked marketplace delivery
│   ├── mission-engine/            # pure event/evidence contracts and verdict reducers
│   ├── hook-runner/               # Node adapter compiled into the portable hook asset
│   └── packs/                     # one workspace + plugin per capability
│       ├── pack-monorepo/         # @voidcorp/pack-monorepo  (plugin harness-monorepo)
│       ├── pack-react/            # @voidcorp/pack-react      (plugin harness-react)
│       ├── pack-nextjs/           # @voidcorp/pack-nextjs     (plugin harness-nextjs)
│       ├── pack-server/           # @voidcorp/pack-server     (plugin harness-server)
│       ├── pack-pwa/              # @voidcorp/pack-pwa        (plugin harness-pwa)
│       └── pack-mobile/           # @voidcorp/pack-mobile     (plugin harness-mobile)
├── apps/                          # private, unpublished tooling
│   └── eval-harness/              # retained scenarios and historical reports; no package
├── test/                          # automated skill tests (citypaul-style)
└── docs/                          # doctrine, architecture, release and decisions
    ├── specs/                     # approved designs
    ├── plans/                     # implementation plans
    │   └── skill-audits/          # historical adaptation notes
    └── decisions-log/             # one Markdown file per ADR
```

## The `.void/` layout and ownership

The top of `.void/` has mixed ownership. Location alone never grants deletion or
tracking authority. `.void/PHILOSOPHY.md` is delivered and manifest-owned;
`.void/PROJECT-DOCTRINE.md` belongs to the project under its existing untouched-template
refresh policy. Hooks remain load-bearing, and machine history remains under `machine/`.

| path | owner | tracking |
| --- | --- | --- |
| `PHILOSOPHY.md` | delivered harness doctrine | ignored only when attested by the install |
| `PROJECT-DOCTRINE.md`, `config.json`, `program.md` | project declarations | tracked |
| `hooks/` | delivered enforcement referenced by native settings | tracked |
| `machine/` | local execution and recovery state | ignored |

The former `installed/PHILOSOPHY.md` is retired through the existing installation
transaction. Only receipt-attested unchanged bytes and permissions authorize removal.
Modified, unknown, or symbolic-link old copies survive; a differing unclaimed new
destination or symbolic link refuses installation. Empty parents disappear with successful
publication; nonempty `installed/` directories and other user content survive. A failure
restores transaction-owned bytes and modes. Legacy observed-state migration remains a
separate pretransaction operation, and never deletes the new philosophy destination.

`VOID_OWNERSHIP` and materialized ownership in `packages/hook-runner/src/void-layout.ts`
classify paths; manifests and receipts prove ownership. Legacy history remains readable
through the existing fallbacks. No blanket `.void/` deletion or directory-wide ownership
is implied.

### Naming what the harness owns in a shared directory

`.claude/`, `.agents/` and `.codex/` are shared: the runtime reads the project's
own skills, agents and commands from the same directories the harness writes
into. Deciding which side a file belongs to is the ignore block's whole job, and
it uses whichever of two regimes is cheaper for that root.

- **By prefix**, for `.claude/skills` and `.agents/skills`. Every shipped skill is
  `void-`prefixed (rule 8), so two pattern lines cover the owned skill directories. A
  pattern also has no stale window: it stays right about a skill the project adds
  long after the last install, which no list can do. This is only sound because
  the prefix is checked — `scripts/anti-bloat-check.sh` fails the build on a
  shipped skill without it, and `test/skills/shipped-skill-carries-the-prefix.test.ts`
  holds the gate itself to that. A convention no build enforces would make the
  manifest the better discriminator, which is what the superseded 2026-08-20
  decision said.
- **By list**, for `.claude/agents`, `.codex/agents` and `.claude/commands`. An
  agent is named for a person you could hire, so no pattern separates ours from
  the project's; they are named individually from the install receipt.

`UNIT_ROOTS` must stay exactly the union of `PREFIXED_UNIT_ROOTS` and
`LISTED_UNIT_ROOTS`, asserted in `void-layout.test.ts`: a root in neither is
covered by nothing and listed by nothing, so its content is committed on the next
`git add .` without anyone deciding that.

Both regimes fail the same way round on purpose. Absent a readable receipt, or on
a project still holding pre-prefix skill directories, harness content becomes
*visible* rather than the project's content becoming *hidden* — derived content
committed is a diff in a review, reversible with `update --untrack-derived`;
a project's own skill hidden is work that leaves at the next clone with nothing
to see. See the decision on naming owned content by prefix then by list.

The migration merges rather than refuses: on a per-file collision the destination
wins and the legacy copy is parked beside it as `*.legacy`. Choosing a winner by
size or date was rejected on evidence — measured across the park, the legacy copy
held more data in one journal and far less in another, so no rule picks
correctly. It runs only inside `update`: writing to a project nobody asked to
have written to is the line this repo does not cross.

The managed ignore block retains both historical journal locations, `.void/runs/`
and `.void/local/`, alongside `.void/machine/`. Refreshing an installation keeps
old observed data out of future staging without hiding declared project files.
Ignore rules do not remove already-tracked journals; history and tracked-file
cleanup remain explicit project decisions.

### Two roots: the work tree and the installation

A command reads and writes code in the **work tree**, the directory it ran in. It also reads what
`init` installed: `.claude/agents`, `.claude/skills`, `.void/PHILOSOPHY.md`, the hook bundle, the
manifest. That install is a property of the **repository**, exactly like the `.git/info/exclude`
file that hides it from git, and it lives in the main checkout. In the main checkout the two roots
are one directory. In a linked worktree they are not, because `git worktree add` restores tracked
files only. The CLI used to have one root and look for both there, which is how an autopilot
worker was told no specialist was installed while twenty-one were (DEV-732).

`resolveProjectRoots` is implemented in `packages/hook-runner/src/project-roots.ts`
and re-exported by `packages/cli/src/lib/project-roots.ts`. It is computed once per command
and gives `workRoot` and `installRoot`. It asks git for the trees: `rev-parse --show-toplevel` for
the tree at hand, `worktree list --porcelain` for the main working tree, listed first by
contract. That first path is built by git from the common directory, so under a submodule or
`--separate-git-dir` it is the git directory itself; it is resolved back to a tree by asking
`rev-parse --show-toplevel` in it, which names a submodule's checkout and refuses where no tree
exists. One filesystem question then decides between two trees: the install receipt under
`.void/machine/`, which `init` writes and git never carries, marks the tree that was installed
into; without it the main working tree is the installation. Outside git, in the main checkout,
in a submodule or `--separate-git-dir` checkout, in a bare repository or with a git older than
the listing, `installRoot` is `workRoot`, so nothing changes there. Paths are canonical, so
macOS's `/var` and `/private/var` never read as two roots. A worktree's `.git` is a file; nothing
here tests it as a directory.

What follows from it, per the decision on runtime state from a worktree: the installed panel,
agents and manifest are read from `installRoot`, as are `status`, `check` and `mission`; `doctor`
judges that root and names both when they differ. Every reader of `installRoot` names that root
in what it prints about it when the two roots differ, and nothing otherwise: a remedy runs where
it is typed, so `doctor`, `check` and `status` (its freshness notice) put `remedyPrefix` in front
of each command; a printed path is read where it is typed, so `status` names its snapshot through
`installedPath`. Both helpers live in the CLI `project-roots.ts`; a new reader uses them rather than
restating the rule. `.void/machine/` is per-repository state, so the mission journal, controller
plan, evidence and the status snapshot are written there, while the ticket, the diff and the
verified command stay in `workRoot`. The session checkpoint stays with its tree.

### Working checkout ownership

Working Git checkouts live outside the repository at the durable location in
[WORKTREES.md](WORKTREES.md). The autopilot orchestrator creates or reuses the
worktree of each ticket it assigns before its worker starts, and the worker's
commits are the record. Checkout lifetime follows the ticket and observed merge,
independently of run/session/presentation lifetime. Useful ignored evidence must be preserved
before removal even when Git reports clean. This does not change repository-owned
runtime state or installation-root resolution above.

## Decision records

Decisions are short Markdown files with light YAML frontmatter, written directly
through `void-decide`. Stable IDs, titles, dates, status and optional `supersedes`
links keep them readable without an authoring engine, generated index or format gate.
Use a unique filename rather than a shared sequential counter. Keep established
directories; new projects may use `docs/decisions/`.

The historical files, IDs, metadata and links remain intact. Ordinary typo, link
and wording corrections use normal Git commits. A reversal or material change is
a new short record linking the previous decision, which stays readable.
`docs/DECISIONS.md` remains the historical landing page. Git records committed
revisions, not uncommitted intermediate edits, and is not an absolute retention
promise against history rewriting. Doctrine updates retain `void-learn` approval.

The public `decisions new`, `decisions check` and `decisions render` commands and
their dedicated authoring, schema, immutability and projection engine are removed.
Existing project readers retain their bounded parsing and historical
compatibility. Project conformance remains a separate capability; it no longer
recommends the removed commands. See the declared-intent reader contract below.

## Stack baseline

The shipped development harness assumes **TypeScript + web**. This is its current specialty baseline, not the final scope of Machine. See `packages/core/src/PHILOSOPHY.md` § "Stack assumption" and [Machine vocation](MACHINE-VOCATION.md).

The Void Machine has no native track. Its Rust workspace was removed without a port, for lack of
a caller ([decision](decisions-log/2026-09-21-void-machine-rust-removal-without-port--ec77d2de-4719-4fe6-8d21-c0dbe403d6ac.md)).
The private TypeScript package `packages/void-machine/` is the Machine foundation. Only its
delegation capability reaches users, embedded in the published CLI as `void-machine agents`
([decision](decisions-log/2026-09-28-kernel-delegation-ships-in-published-cli--0cfd77e6-1e8e-43e7-9d07-be5f1691b9c7.md));
the package itself is never published. The autopilot loop's kernel (state rebuilt from the tracker, GitHub and git, the slot
and collision rules, the shared-state fingerprint and the merge refusals) lives in
`packages/cli/src/lib/autopilot/`. Other specialties do not require a sibling repository
or another engine by default; any physical separation needs a demonstrated boundary.

## Delegated agent runs

`void-machine agents` (`packages/cli/src/commands/agents.ts`) is the one path by which a
coordinator launches, follows and closes a delegated agent. The CLI only parses and prints; the
kernel owns the rest, in its layers: `core/delegation.ts` (run states, admission, transitions,
pure), `runtime/delegation.ts` (ports and the observation loop, pure), `adapters/runtime/claude-session.ts`
(Claude Code background sessions), `adapters/store/run-registry.ts` (files) and
`application/agents.ts` (composition). A run is a `claude --bg` session named `vm-<runId>`; its
live state is read from `claude agents --json --all` every five seconds, one observation at a
time per mission. The brief travels in a file the session is pointed at, never on argv, and the
role fixes the permissions (`work`: `auto`; `review`: the native `--agent` type with `dontAsk`).

Runs are recorded under `<main checkout>/.void/machine/runs/<mission-id>/agents/<runId>/`,
resolved from the common Git directory so a run dispatched from a worktree lands where the
coordinator reads it. Each transition is linked under its sequence number, so it is recorded
once even when two processes observe. The final message comes from the `lifecycle
delegation-result` Stop hook, which follows a claim keyed by the native session id
([decision](decisions-log/2026-09-28-delegated-result-correlated-by-session-id--af7d9cc5-2dab-4908-a908-44e4121510e9.md)).
`dispatch` refuses, with the repairing command, when Claude Code is missing or older than
2.1.257, the workspace is not trusted, or that hook is not installed. These adapters
remain available to finish legacy runs and read their journals.

New orchestration composes `void-orchestrate` and native runtime capabilities.
It publishes [worker lifecycle observations](WORKER-LIFECYCLE.md) in the canonical
mission journal. External plugins own presentation; active delegation and status
paths never discover or control a multiplexer. `agents status --json` projects
journals without querying runtimes or altering mission state.
Historical presentation adapters remain inert on these paths. Existing legacy
sessions and transitions remain collectable. The existing Herdr metadata hook is
an explicit migration exception tracked by DEV-1134, not the new presentation API.
See [supervision](NATIVE-SUPERVISION.md).

Mission Engine remains the policy authority. Native specialist request/start/completion
receipts preserve actual opaque context IDs or digest-bound artifact provenance.
`autopilot review --mission` collects only exact commit/base/acceptance-criteria-bound
independent receipts after worktree and protected-path checks. Missing evidence stays
pending under the existing deadline/budget; a report status never authorizes merge.
Existing legacy attempts keep their collector, while new attempts need no kernel
transport. The local verdict, merge hold, admission and protected-path gates remain.

Each run keeps the runtime it was dispatched to (`--runtime claude|codex`), and every command
reaches it through that runtime's port; one runtime that cannot be read never holds another's
runs. A Codex run (`adapters/runtime/codex-daemon.ts`, `adapters/runtime/codex-thread.ts`) is a
thread of Codex's own app-server daemon, named after the run and reached on the daemon's control
socket for one bounded exchange per command
([proposed decision](decisions-log/2026-09-28-codex-runs-are-threads-of-native-daemon--5dd5306b-721f-4e9b-b592-c765c8eb823e.md)): the
daemon supervises the thread, and the kernel owns no Codex process. The role fixes the thread's
sandbox (`work`: `workspace-write`; `review`: `read-only`) with `approvalPolicy: never`; an
approval asked anyway is surfaced as `waiting-human`, never answered. The runtime reports the
final message itself: the kernel records it once per turn and checks it against the output schema
the run was dispatched with (`--output-schema`), keeping an answer that does not conform, marked
so. A launch acknowledgement may carry the whole native session id, so the run's view exists from
the dispatch on. Each adapter declares its view, capture and structured-output capabilities with
their provenance, and `status` says why a run has no view.

## Stack profile compilation

`packages/core/src/profiles/*.yaml` is the certified stack-knowledge catalog. Consumer extensions use
`.void/profiles/*.profile.yaml`; the explicit suffix lets policy overlays coexist in the same
directory. The CLI loads both through a bounded, alias-free, root-confined YAML adapter and the
mission engine validates and routes the resulting declarative contracts without filesystem I/O.

Routing is file-owner scoped. Each changed path belongs to its longest matching workspace package;
root technologies are inherited, while sibling technologies are not. A web TSX change can select
TypeScript, React, and Next.js without selecting Expo or SQL from neighboring packages. Every
decision is `applicable`, `not-applicable`, or `degraded`, carries the detector inputs and a stable
hash, and is compiled into the mission plan. Expired profiles and unknown or uncovered versions
degrade and require review against the profile's official sources. See `docs/PROFILES.md`.

## Agent runtime parity (Claude Code + Codex) — the adapter seam

The harness authors **one doctrine** and compiles it to each agent runtime through a **runtime adapter** (`packages/cli/src/lib/runtime-adapters.ts`). Today: **Claude Code** (via `CLAUDE.md` + native `.claude/skills`, `.claude/agents` and project hooks) and **Codex CLI** (via `AGENTS.md` + `.agents/skills`, native `.codex/agents` and a `.codex/` safety floor). The npm tarball is the default source; the Claude marketplace is an explicit secondary adapter. This is the *agent-runtime* axis; the orthogonal *model-provider* axis (Anthropic / OpenAI-compatible / Ollama / custom) is a separate seam and is deliberately not conflated.

The seam is the load-bearing rule: **core commands never branch on a runtime name.** `init`, `runtime add`, `doctor`, and `status` iterate the adapters. Adding a runtime (Codex exec, Hermes, a local agent) is a new adapter object registered in `ADAPTERS`, with zero edits to the commands. Each adapter owns exactly its runtime-specific surface: `detect`, `prerequisites`, `wire` (its active layer + **its own** doctrine doc), `inspect` (executable postconditions), and `doctorChecks`.

Rules:

- **One common instruction owner.** `AGENTS.md` carries shared doctrine references and explicit native invocation syntax. Claude receives a thin `CLAUDE.md` import using `@AGENTS.md`, including on Claude-only installs. Codex discovers `AGENTS.md` directly and follows its instruction to read doctrine; it does not expand `@` imports.
- **Preserve user content.** The installer patches only managed blocks in both files. Adding Codex later keeps the common instructions idempotent. An AGENTS imported by Claude alone is not proof that Codex is wired.
- **Behavior replaces mechanical parity.** Real fresh native contexts prove Claude import loading and Codex discovery without duplicate common instructions. Section-heading parity, sister-document staging, and the exclusive parity test/script are retired; runtime installation and preservation tests remain.
- **`init` wires each selected runtime's layer via its adapter**, gated by `--runtime <claude|codex|both>` (default: auto-detected footprint, else both). Claude receives native project-local skills, agents, commands and hooks; Codex receives `.agents/skills`, native `.codex/agents` and `.codex/hooks.json`. The package is bundled with all CLI runtime dependencies, so a tarball installs offline. `--source marketplace` is opt-in and is the only path that checks `gh`/marketplace access.
- **Publication is transactional.** `init` seeds only shared merge targets into an isolated stage, compiles and executes each selected adapter's doctor smoke there, then atomically publishes a finite mutation set. Every target is snapshotted before the first write; a failure restores bytes and modes and removes only transaction-created paths. `.void/machine/receipts/install-v1.json` hashes files the install created, already owned, or found already identical byte-for-byte to what it compiled — a managed asset matching our own output is ours, and letting it fall out of the receipt is what made a later version meet an asset it could not recognise. Unowned native conflicts fail unless `--force` (all of them named in one message, not the first alone), and even force never grants deletion ownership over a pre-existing file.
- **Layout repair survives install failure.** `update` migrates legacy layout before invoking
  `init`. That idempotent repair is outside the install transaction and remains applied if
  installation fails. The failure message preserves the underlying error and names this boundary;
  it does not claim that every failure rolled back or that publication never happened.
- **Failed installs clean before exiting.** The owned compilation stage is removed before the
  failure exit, as well as after success. A test observes staging paths at the exit boundary:
  throwing from a mocked `process.exit` would otherwise run `finally` and hide a real-process leak.
- **Consumer conformance has one artifact identity.** A clean exact-SHA checkout packs the npm CLI
  once and records package identity, source SHA and tarball SHA-256 in a canonical manifest. One
  orchestrator makes install, hook and Autopilot suites consume that same verified tarball through
  a minimal environment and fixture-local state. CI fans the immutable pair out to Linux, macOS and
  Windows; elapsed time is an observation, never a correctness threshold. ProjectGraph stays in a
  separate path-filtered matrix because it is a distinct published package and portability
  boundary. Test execution uses native Vitest projects for the pure mission engine, local
  integration fixtures and loopback-dependent UI/daemon/note/signal families. Ordering investigations use
  explicit native shuffle/seed arguments; there is no recurring certification campaign.
- **Runtimes are added a posteriori without friction**: `void-machine runtime add <runtime>` wires exactly that runtime's layer on an already-`init`-ed project, touching nothing the other runtime owns (verified byte-for-byte in tests). `runtime list` shows which are wired. This is the `void runtime add` command from the multi-runtime spec.
- **Pack and update lifecycle uses the same transaction.** Local `add`/`remove` compile the exact
  config pack set and prune only unchanged receipt-owned stale assets. Local `update` recompiles
  from the running CLI without a remote fetch. Legacy/explicit marketplace receipts retain their
  cache and remote-pin adapter.
  `init` resolves one effective pack set before staging: the deduplicated union of retained
  declarations and requested packs, or only the requested set under `--replace-packs`.
  Configuration, runtime assets and the installation summary use that same set. Existing pins
  and unrelated project settings stay intact; replacement uses the existing owned-asset pruning.
  `hydrate` inherits this reconciliation through `init`, including a clone with no local assets.
  A fresh noninteractive install without pack declarations or flags remains core-only. Unreadable
  configuration refuses reconciliation unless the existing `--force` overwrite verdict applies;
  malformed pack maps or pins and unknown retained names receive explicit diagnostics rather
  than a successful core-only install. `--force` does not erase readable project configuration.
  Local `add` also refuses an unreadable `.void/config.json`: it cannot reconstruct the retained
  selection safely, so it leaves the configuration, installed packs and receipt untouched and
  reports no successful addition. Restore valid JSON with the complete retained pack map and
  pins, then rerun `void-machine add <pack-name>`. The legacy marketplace settings-only fallback
  remains separate; it is not a recovery path for a local installation.
- **The harness owns exactly the skills it ships; the project owns every other one.**
  `.claude/skills/` and its siblings are shared directories, and the manifest — not the path —
  answers which side a file is on. A skill the harness does not ship is never ignored and never
  written to; a skill it does ship is its alone to modify, so a locally altered copy is restored
  rather than defended. See the harness-owns-its-skills-project-keeps-its-own decision.
  Install preparation restores changed regular managed files when the previous receipt or
  committed manifest claims their path, renews their receipt ownership, and names each locally
  altered file after the transaction succeeds. Unclaimed collisions stay with the project and
  are reported; symlinks and non-files refuse publication. `--force` remains for explicit recovery
  of ambiguous legacy ownership/configuration, but is unnecessary for these restorations and
  does not override collision withholding, non-regular targets, or grant stale-file deletion.
- **Ownership is the union of the two proofs, never a choice between them.** The receipt is
  machine-local and records what *this machine* wrote; the committed `.void/install-manifest.json`
  names the paths *this version* owns and travels with the repository. `update` completes the
  receipt with every manifest path it does not cover — the receipt staying authoritative on any
  path both name, since only its hashes tell a hand-edited file from an untouched one. An absent
  receipt (every fresh clone) is the degenerate case of the same mechanism, not a separate route.
  See the ownership-is-union-of-receipt-and-manifest decision.
- `doctor` iterates the *detected* adapters for each runtime's wiring + doc health; local marketplace configuration checks apply only to an explicit marketplace install; remote comparisons belong to `check`. Adapter inspection distinguishes `installed`, `wired`, `fired`, and `observed`. The `fired` postcondition executes the installed Node runner against an isolated fixture and reads back its canonical event; a zero exit without that event stays red. In every repository, including the source checkout, `doctor` checks the published installation at `installRoot`. It never consults npm, marketplace remotes or GitHub authentication, and never substitutes self-host for an absent install. See `docs/CODEX.md`.

Current source and published-floor maintenance follows the coordinator procedure in
[WORKTREES.md](WORKTREES.md#current-source-and-published-installation).

### Co-owned project files and pre-write protection

`packages/hook-runner/src/co-owned.ts` owns the pure, exact co-owned path policy.
The CLI re-exports it from `src/lib/co-owned.ts` for installation and manifest
verification. Its six paths are `.gitignore`, `.void/config.json`,
`.void/PROJECT-DOCTRINE.md`, `.claude/settings.json`, `CLAUDE.md` and `AGENTS.md`.

For tool writes, `protected-file` refuses manifest-listed exclusive assets,
including delivered skills, agents and hooks. A normalized project-relative
co-owned path skips only that ownership refusal; nested namesakes and prefixes
do not qualify. Lexical secret, credential, key, lockfile and Git metadata checks
remain active, as do independent content scans. Claude and Codex share this rule.

The same handler checks a separate read-intent model before write-only dispatch
and edit overrides. Only the environment filename classifier is shared with
write protection: reading lockfiles or installed assets remains allowed. Native
read/search scopes and a bounded direct-shell subset are checked without reading
target contents or walking directories. See [the read boundary and its limits](CODEX.md#secret-environment-reads).

The credential-name heuristic permits source filenames ending in `.js`, `.jsx`,
`.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts` or `.cts` (case-insensitive), such as
`client-secrets.mjs` and `client-secrets.test.mjs`. A source module need not be a
test: the filename describes code that handles credentials, not their values.
This exception applies only to that heuristic: environment files, keys, credential stores, lockfiles,
Git metadata and manifest-owned assets remain protected, including in mixed
target operations. Test directories alone and trailing extensions such as
`.test.json` or `.test.mjs.bak` do not qualify. These source modules
receive the full `secret-content` policy, even inside fixture/generated directories
and with uppercase names or Windows separators. High-confidence tokens and generic
secret assignments (including camelCase names such as `clientSecret` or `apiKey`)
are refused. Every assignment is checked independently: an exempt placeholder,
hexadecimal value or UUID cannot mask another sensitive value on the same line.
The explicit synthetic line marker and unrelated test/fixture exemptions are unchanged.
For Bash/shell, the existing redirection/`tee` extractor supplies targets but no
inspectable content. The registered `protected-file` hook therefore refuses
credential-named source-module targets from those operations; use Write, Edit or
apply_patch with explicit content instead. An explicitly empty edit is valid
content and remains allowed. A patch and a shell redirection to the same target
still refuse. This does not expand the shell extractor into an evaluator: paths
computed by programs or unsupported shell syntax remain outside its coverage.
Claude's protected-file matcher includes `Bash`; Codex's matcher also covers its
canonical `Bash` shell/exec events. Both route recognized shell destinations to
the same Node rule. This is a deterministic decision only for an invoked supported
payload, not a complete mediation boundary for arbitrary commands. Native hook
loading/trust and blocking responses must be verified separately from generated
manifest tests. Codex continuation via `write_stdin` does not invoke PreToolUse
again and some specialized tools opt out. See the official
[Codex tool coverage](https://learn.chatgpt.com/docs/hooks#tool-coverage) and
[Claude blocking exit codes](https://code.claude.com/docs/en/hooks#exit-code-2).
An instruction to avoid shell writes is behavioral guidance, not deterministic protection.

The existing `allow-secret-pattern:` marker exempts only the line containing it
and should explain an intentional synthetic fixture. It is not proof that content
is safe, nor authorization to edit real credentials. Detection inspects added
text, not evaluated code: build synthetic token values from inert pieces instead
of storing complete credentials. Placeholder and non-secret-value rules also
retain their existing semantics.
The marker cannot authorize an uninspectable shell write. Allowing source authoring
does not authorize running it: external credential operations still require precise
user consent, verified opaque/direct transfer outside model context and metadata-only
verification under `void-security`. Installed instructions in an active
session do not change retroactively when a project updates its harness.

Checked-out CI evidence retains its existing exemption from pre-write ownership
checks. Neither boundary proves human approval or enforces managed blocks;
doctrine changes still require the explicit approval owned by `void-learn`.
See the [co-owned protection decision](decisions-log/2026-10-11-co-owned-tool-write-protection--6d3bbad2-35d7-4bfe-884a-70e95cff0239.md).

### Scoped external credential operations

`packages/hook-runner/src/lifecycle/context.ts` emits the short session-start condition;
`void-security` owns the detailed operational policy. Explicit consent may authorize
external creation, storage or rotation for named resources and an approved destination, with
least privilege and a bounded lifetime. Values stay outside model context through verified
confidential tools; success is checked with non-sensitive metadata. Broad delivery or autopilot
consent is insufficient, and an uncertain mutation is reconciled before a retry.

This instruction boundary adds no broker, provider integration or local guard exception.
Protected-file and secret-content rules still refuse local writes, and runtime permissions,
sandboxing, role restrictions and higher-priority instructions remain binding. Shell inspection
and MCP hooks do not prove external transfer confidentiality; the selected provider/runtime tool
owns execution. Synthetic policy scenarios qualify instructions, not a live provider integration.
See the [approved contract](specs/2026-10-13-scoped-credential-operations.md) and
[decision](decisions-log/2026-10-13-scoped-external-credential-operations--a8bc006f-7264-4788-b804-62ae23e2214a.md).

### Capability, not lowest common denominator

Parity settles *what* is installed. It does not settle *how* a pass runs when the
runtimes differ in what they can do, and they do. Measured against the official
documentation of each:

| | Claude Code | Codex |
|---|---|---|
| parallel subagents | 20 concurrent | 6 (`agents.max_concurrent_threads_per_session`) |
| agent to agent | `SendMessage` + sibling roster; agent teams add a shared task list | none — "subagents don't directly communicate with each other" |
| availability | teams are experimental, off unless `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` | native |

**A pass declares the capability it wants; each adapter takes the maximum its
runtime offers; a runtime that lacks it degrades rather than blocks.** A review
wanting N independent adversarial lenses becomes a debate between teammates on
Claude, successive arbitrated fan-out rounds on Codex, and one lens at a time on
a runtime nobody has written an adapter for yet — slower, still correct.

Levelling every pass to the intersection would be the tempting mistake: it caps
quality at the weakest supported runtime forever, and each new runtime can only
lower the ceiling. Designing to the strongest makes the harness single-runtime in
practice while claiming otherwise. Both are rejected in the
adapters-take-each-runtime-maximum decision.

Three rules keep the degradation honest:

- **The output contract does not vary with the runtime.** Only the execution
  does. Without that, certification could no longer tell a degraded run from a
  failed one, and two projects on two runtimes could not be compared.
- **The result names the execution that actually ran.** A fan-out reported as a
  debate is a claim about evidence that does not exist. Same rule as everywhere
  here: the proof, not the memory.
- **Capability is detected, never inferred from the runtime name.** Agent teams
  are off by default, so a Claude session may legitimately have to fall back, and
  branching on the name would report a capability the session does not have.

The declaration lives in the mission plan, so no core command learns a runtime
name — the same seam that already holds for `init`, `doctor` and `status`.

### Consumer authority and session handoff

Generated runtime docs load checkpoint and Git observations. Explicit config `autopilot`
`schemaVersion: 3` with boolean `enabled` is the sole autonomous authority. The native milestone
located through `progress.provider/scope/states` links the approved plan and owns membership.
The orchestrator verifies actual tickets, blockers, holds and workers before selection; the
kernel consumes observations without claiming independent provider verification.

The single reader `autopilot/authority.ts` serves admission, review, fingerprints, publication
and doctor. V2 remains readable by general configuration for preservation but never admitted;
no historical fallback or automatic promotion exists. Historical programme files remain
project-owned and untouched by init/update/packs. See [migration and public API changes](AUTOPILOT-AUTHORITY.md).

A bounded planned selection is refreshed where evidence changed, preserving human priorities
and assignments. Multiple engaged tickets are reconciled, uncertain workers are not duplicated,
and ambiguous arrivals do not stop independent authorized work. Missing required provider,
scope or plan blocks dependent selection only; offline checkpoint and Git remain available.
Human holds, protected-path changes and deployment promotion remain human.

### Session update proposal

For a local installation behind the cached published version, `freshnessRelay` supplies
SessionStart model context asking the agent to offer `void-machine update` once near its
first reply. The offer explains that update writes project files and links the public
[release notes](https://github.com/voidcorp-core/void-machine/releases) for possible breaking
changes. Execution requires explicit human permission, including during autonomous work.
Refusal or silence leaves the task proceeding without updating or repeating the offer in
that session. This is agent guidance, not a technical authorization barrier. Current,
ahead, unknown, marketplace and unknown-source cases remain silent; the terminal notice,
cached detection and background refresh keep their existing behavior and startup budget.

### Manual checkpoint and semantic resume

`void-checkpoint` owns semantic residue and the judgment to start a fresh session for a
separate subject or condense coherent work. It absorbs the retired `void-context`;
`void-orchestrate` retains fresh investigation and referenced synthesis. Historical
`context-management`, `context` and `void-context` names point directly to
`void-checkpoint` in the reference register, not a native invocation redirect.
Only intact receipt-owned retired copies are removed; divergent copies and local
semantic checkpoints are preserved. No new recovery mechanism is introduced.

`void-checkpoint` remains the explicit save action. `mission-engine` parses it and composes checkpoint,
Git and freshness diagnostics; `hook-runner` observes and injects the bounded result
at `SessionStart` in both runtimes. No mechanical revision or seal is required. Legacy mechanical
blocks are ignored, and hooks never rewrite checkpoint files or acquire checkpoint locks.
There is no continuous tracker, threshold reminder or end-of-session audit.

Optional `Engaged work` and `Planned work` sections use the shared multiline prose codec, preserving
exact references and intended order without the older list fields' 200-character item limit.
They count as useful checkpoint content even alone. Objective/Position identify the project and
milestone, State carries evidence and dirty files, and date/branch/head bind observations to Git.
CLI human/JSON output preserves the work; the injected resume summary stays within 4,000 characters,
reserving the observed full checkpoint's project-relative path and a no-authorization notice before
optional content. Truncation is explicit and never changes the source file; legacy paths remain read-only.

The orchestrator reads the full handoff needed, verifies tickets/PRs/Git and reconciles workers before
resuming or delegating. Saved intentions may be reordered; actual dependencies still apply. Completed
work is removed only after observation. Removing planned work neither closes a remote ticket nor
deletes a worktree. Offline checkpoints name unavailable evidence; only dependent provider actions wait.
No decisions after the last checkpoint are recoverable from it. Programme context remains until fresh
native resume proof on Claude and Codex; installed-hook subprocess tests prove wiring, not that proof.

Herdr's read-only context measurement is isolated in `herdr-context.ts`. It reads at most
1,048,576 bytes from the tail of a regular transcript using no-follow descriptors, canonical
containment and identity checks before and after opening. Claude's external project transcript
also requires an exact bounded session ID. Configuration reads are capped at 65,536 bytes.
Only Claude's latest complete `message.usage` record and a configured positive
`context.windowTokens` produce an occupation percentage; Codex, unknown windows and unavailable
transcripts produce none. No cursor, checkpoint, lock, revision or threshold state is written.
This does not change Herdr's optional discovery or verified-target command boundary.

### Workflow and command discovery

The [essential workflow guide](CHEATSHEET.md) is maintained by hand. Native
runtime discovery owns skill availability; `void-machine --help` owns CLI
reference and `doctor` diagnoses installation wiring. The generated cheatsheet
and export command have been retired. `lib/command-catalog.ts` still supplies
metadata to dispatch and help, with an exhaustive typed handler map.

### Source self-host boundary

`void-machine self-host sync` is the only supported dogfood compiler for this
meta-repository. It hashes bounded, symlink-free current inputs, builds the hook
runner and a disposable runtime-adapter worker directly from TypeScript, then
wires `.void/machine/generated/.staging-*` through that current-source worker. The
source set is hashed again before publication; concurrent drift aborts.
Publication swaps the complete directory to `.void/machine/generated/current`; a
failed swap restores the last green artifact.

The deterministic receipt records the source hash and every owned
file's bytes + mode. An identical sync is a no-op. `self-host doctor` separately
reports source staleness, artifact drift, discovery, adapter hook smoke,
canonical event replay and native runtime availability. Missing runtime CLIs are
degraded, never certified or silently green.

Doctor probes receive a minimal portable child environment plus their explicit
`VOID_*` contract. Provider credentials, registry tokens, home paths and other
ambient configuration never cross that process boundary.

This boundary never writes `packages/core/`, root `CLAUDE.md`/`AGENTS.md`, or
root `.claude`/`.codex`/`.agents` surfaces. All generated files and runtime probe
metadata are gitignored. Explicit `self-host doctor` always fails on missing, stale or drifted
artifacts and never builds them. Optional runtime absence remains degraded and untested.
Legacy receipts with rollout modes remain readable, but cannot weaken a structural failure or
force a rebuild solely for their mode; new receipts contain only Unix file permission modes.
The former `--mode` flag is rejected explicitly. Ordinary doctor remains a separate local
published-install check; `--no-remote` is a compatible no-op. Documentary conformance repair
and its `--fix`/`--dry-run` flags have been removed; documents and decision history remain.

## Agent model tiers

`void-orchestrate` owns native model selection: explicit user choice, task risk, and supported
runtime controls. `void-implement` composes that policy instead of pinning commercial names
or reviving the retired `workerTier()` mechanism. No provider router or new configuration layer.

Authored legacy Claude agents still carry native `model:` defaults such as `sonnet` or `opus`;
these are runtime-specific defaults, not universal price/capability rankings. Never forward
these aliases to another runtime or invent equivalents. A new authored
runtime-specific agent declares a supported native default, including inheritance where suitable.
Canonical cross-runtime specialists omit a model and retain canonical budgets; native dispatch
uses only the current runtime's supported controls and precedence. A default never overrides
an explicit user choice silently. Existing reviewer definitions and permissions stay unchanged.

When selection is unsupported without a user override, inherit/default transparently. If an
explicit choice cannot be honored, stop that dependent launch. Requested identity does not prove
effective identity; absent runtime reporting stays unknown. Detailed model/version observation
belongs to DEV-863, not a second registry. Application API budgets remain `void-llm-cost-discipline`'s
separate concern. See the [native model choice decision](decisions-log/2026-10-23-native-model-choice--37476618-9e72-4199-ab31-853fde5548ff.md) for the retired workflow's supersession.

## Application LLM cost policy

`void-llm-cost-discipline` governs application API quality, latency and cost choices.
Native agent selection stays with `void-orchestrate`. The policy declares Anthropic's
external `claude-api` skill through portable compatibility/metadata fields; its
absence blocks only dependent Anthropic work. Other providers keep their own contracts.
The declaration neither installs that dependency nor checks its presence automatically;
setup verification remains planned in phase 6 of the approved harness v9 plan.
No provider switch or Managed Agents migration follows from that dependency.
Review applies the policy; no installed hook enforces LLM cost budgets.
The unwired cost script was retired with the other [unwired hooks](UNWIRED-HOOK-RETIREMENT.md).
Model IDs, prices, cache limits and SDK recipes remain in applicable official sources.

## Native specialist contracts

The 16 canonical product, architecture, engineering, review, and conditional PDF roles live under
`packages/core/src/specialists/*.yaml`. The strict loader
bounds files, disables YAML aliases, rejects unknown keys and duplicate identities, then each
runtime compiler embeds the same instructions and structured result schema. Claude receives
`.claude/agents/*.md`; Codex receives `.codex/agents/*.toml`. The five older Markdown critics also
compile to native Codex TOML, so no agent is represented as an inline skill.

The Claude marketplace reads discoverable `packages/core/dist/agents/*.md`. The 16
specialist Markdown files are generated artifacts, not a second doctrine source:
tests compare them byte-for-byte with the YAML compiler. Runtime health derives the expected identities from that same catalog rather than a
parallel role list. Installed files are receipt-owned and updated transactionally.

The lightweight dispatch health probe checks native specialist assets without rerunning the hook
smoke on every controller step. Claude specialists are `available`: their explicit `tools`
allowlist excludes mutating built-ins and reaches no inherited MCP tool. Codex remains `degraded`:
its TOML declares `sandbox_mode = "read-only"`, disables web search and MCP servers, but the parent
turn can override the sandbox and Codex has no per-agent process allowlist. Discovery remains
useful; Codex orchestration may not claim enforced isolation until a runtime probe proves it.

## Boundary principles

### Core vs Packs

This is the current development-harness layout, not the generic Machine kernel.
Its stack rules must not automatically govern unrelated business missions.

| Concern | Where |
|---|---|
| TypeScript + web craftsman discipline (universal within that stack) | `core/` |
| Process skills (brainstorm, planning, debugging) | `core/` |
| Hook sources and assembled adapters | `packages/core/src/hooks/` → `packages/core/dist/hooks/` |
| Framework-specific patterns (Next.js, React Native, etc.) | `packs/<pack>/` |
| Framework-specific extensions of core skills | `packs/<pack>/` (can extend, not override blindly) |
| Package-manager / monorepo-tool specifics (Bun, Turbo, pnpm) | `packs/pack-monorepo/` |

**Rule**: a file in `core/` may assume TypeScript, Zod, `tsc`, vitest-style discovery. It may NOT assume a specific framework (Next vs Remix vs SvelteKit), a specific runtime (Node vs Bun vs Deno), or specific monorepo tooling. Those decisions live in packs and are read from `.void/config.json` at runtime.

### Portable hook runtime

Inline enforcement rules live as pure TypeScript in
`packages/hook-runner/src/rules/`. Lifecycle policies and bounded imperative
adapters live under `packages/hook-runner/src/lifecycle/`. The generated
`_void-hook.mjs` normalizes Claude and Codex inputs, bounds invalid/binary
payloads, executes commands with `shell:false`, applies timeouts and maps common
verdicts to exit 0/2.

Native Claude and Codex manifests invoke that bundle directly. A local install
stages exactly one runtime asset, regardless of platform. The short shell files
under `packages/core/src/hooks/`, assembled into `packages/core/dist/hooks/`,
are compatibility adapters for older installs; v3 manifests,
receipts and health checks do not depend on them. `_hooklib.sh` and `_checks.sh`
remain characterization inputs only and are not part of the active runtime.
The local runtime therefore requires Node only, not `jq` or a POSIX shell.

`outcome-meter` records successful runtime tool outcomes through the existing event boundary.
`PostToolUseFailure` returns without manufacturing a `runtime.tool.completed` event. It does not
track repeated reads, persist a read-loop cache, rewrite results or add context advice.

Test focusing, explicit `any`, console usage and undeclared package imports are
validated through the project's existing syntax-aware linter. TDD evidence comes
from relevant observed tests, not from a sibling-file or declaration write gate.
The former TypeScript syntax worker and its paired-asset health requirement are
removed. Both runtimes still execute the same portable hook runner for targeted
security checks. See [test evidence and validation](HOOK-TEST-EVIDENCE.md).

An update uses the existing receipt-backed transaction to retire an unchanged
owned worker file. Locally modified or unowned files are preserved; adding one
runtime may retain an older inert asset owned by the other installation. Health
checks must not require that obsolete worker for the new runner. Installation
proofs still cover runner execution, owned-file integrity, preservation of user
files and rollback. Existing released installations retain their behavior until
updated; rebuilding sources does not activate them in the repository root.

Every active hook records a bounded, redacted `hook.completed` event. Lifecycle
states distinguish `ok`, `skipped` and `degraded`; enforcement additionally
records `blocked`. Formatting touches only files named by the tool call. Output
trimming spills the full result under `.void/outputs/`, and typecheck is scoped
to changed TypeScript plus the nearest tsconfig where the command supports it.

Two content-aware hooks sit beside the filename/path guards:

- **`secret-in-content.sh`** (PreToolUse Edit|Write, blocking) — the companion to
  `protect-sensitive-files.sh` (which only guards known secret *filenames*). It
  scans the edit's new content for high-confidence vendor tokens (AWS/GitHub/
  Stripe/OpenAI/Anthropic/Slack/Google keys, PEM headers) and one guarded generic
  rule (a `*_KEY|_SECRET|_TOKEN` var or camelCase `Key|Secret|Token|Password|Passwd`
  suffix assigned a long, mixed, non-placeholder literal — excluding UUIDs, git shas,
  and env indirection). Bounded to the edit
  (never the repo; that is gitleaks/CI). Escape hatch: `// allow-secret-pattern:`;
  high-confidence signatures apply in every path, including tests, fixtures and
  generated files. Only the ambiguous assignment heuristics retain their fixture
  exemptions (credential-named source modules still receive all checks). Synthetic
  values should be assembled at runtime or explicitly marked on the exact fixture
  line. The marker applies only to its own line, never another line or file. Local
  hooks and the CI diff driver share this policy and report locations, not values.

### Pack independence

A pack **may not carry a bundled runtime `dependencies` edge on another pack** — that hides a dependency graph and couples release cycles. If two packs share substantial logic, that logic belongs in `core/`.

One exception is allowed: an **explicit, documented `peerDependency` of composition** — a stack pack that deliberately presupposes another (e.g. `pack-nextjs` peer-depends on `pack-monorepo` for the `Result`/`ok`/`err` primitives, and `init` co-installs them). This is not a hidden edge: it is declared in `package.json` `peerDependencies`, documented in the pack README, and the consumer installs both. Extracting three functional primitives into their own package to avoid it would be premature (see `void-package-extraction`). Prefer this over a new shared package when the shared surface is small and the composition is intentional.

### Security scanner results

The Semgrep adapter uses local rules and `scan --error --json`: `--error` makes
findings return exit 1 (see the [Semgrep CLI reference](https://semgrep.dev/docs/cli-reference)).
The runner also reads Semgrep JSON on exit 0 so successful execution cannot hide
findings. Missing, malformed or error-bearing reports leave the scan errored;
valid findings still reach the mission engine's classification and blocking policy.
Other scanners retain their declared exit-code contracts.

### CLI scope

The published CLI installs and maintains the development harness in project-local
runtime files, adds selected stack packs, checks health and exposes the documented
mission, delegation and delivery commands. See the README for the current install
surface; it is not limited to Claude and is not a global-only installation.

Installation and update do not edit the consumer's business code. An agent's
authorized development mission can do so. This maintenance boundary does not
prohibit Machine's wider action responsibility. A future Cortex entry point must
reuse the appropriate existing capabilities; this document defines no new API.

### Product identity: one source

Which repository hosts the product, which npm package ships it and which commands start it are
written once, in `packages/core/src/data/identity.json`, with the names it carried before (a former
repository slug, a former package and its last major). Nothing else spells them in code:

- TypeScript reads `PRODUCT_IDENTITY` from `@voidcorp/hook-runner` (`src/identity.ts`, which
  validates the document). The import is bundled, so the CLI and the hook runtime carry the
  identity of the release that built them and read no file at run time.
- Plain-ESM scripts read `scripts/product-identity.mjs`, which resolves the JSON relative to its
  own file: a guard running from a trusted checkout reads that checkout's identity, never one a
  pull request brought. Workflows check out the complete trusted control tree.
- Files that cannot import (package and plugin manifests, workflows) repeat the values, and
  `test/identity/product-identity.test.ts` fails when one disagrees, when code spells a slug or
  package name, or when a former name survives outside the historical record.

Workflow guards keep their literal (`EXPECTED_REPOSITORY`, `EXPECTED_PACKAGE`): the guard runs
before any checkout, from the workflow file of the protected branch, and a fork that copies the
file compares its own `github.repository` against a slug it does not have. Each installed command
is a bin file named after it; a deprecated one runs the same CLI with one line on stderr.

The same source names what the product writes into a consumer's files and reads from their
environment, because a release cannot rewrite what an older one left there. `markers` derives the
begin and end of each managed block (CLAUDE.md and AGENTS.md, `.gitignore` and
`.git/info/exclude`, legacy mechanical blocks of `.void/machine/checkpoint.md`) for the current
namespace and every former one; `environment` names the current settings prefix and the former
ones. Every managed write uses the current name, every read accepts any of them. Checkpoint blocks
are recognized only to exclude retired mechanical content from semantic resume:

- `managed-block.ts` (hook-runner) is the only finder of a managed block. It puts the new block
  where the first recognized one stands and drops any other, so an update from a release that used
  a former name converges on one block, never two.
- The mission engine parses the checkpoint without owning a brand: `checkpointCodec(markers)` is
  bound once to the identity in `lifecycle/checkpoint-codec.ts`, and the CLI reads through it.
- `productSetting(env, name)` is the only reader of a product setting. `VOID_MACHINE_<NAME>` wins
  whenever it is set; `VOID_HARNESS_<NAME>` is read only when it is absent.

Mission event sources (`void-harness:mission.*`) are a wire format written into every run journal
and compared on read, not a name a person reads; they keep their value (see the brand dual-read
decision).

## Inter-plugin contracts (the core-hub model)

The core plugin is **always installed** and acts as the hub between plugins. A sibling plugin (today: `forge`, the ideation pipeline) routes into the core's execution capabilities (`void-brainstorm`, `void-plan`, `void-ticket`, `void-tdd`, ...) rather than reimplementing them or dangling a pointer at an external runtime skill. The nominal routing assumes the core is present; the coupling is nonetheless a **versioned artifact contract**, not a hard plugin dependency, so each plugin still makes sense alone — forge degrades to producing a standalone spec, core works with a hand-written spec.

Re-splitting core into `core` + `dev` (execution) sub-plugins is explicitly **deferred (YAGNI)**: one core-hub is enough until a second consumer of the "execution" half exists.

### The forge → harness spec contract

The interface is a markdown spec the harness **owns the format of**, dropped by forge (or a human) at `docs/specs/YYYY-MM-DD-<slug>.md`. Frontmatter marks provenance and the recon summary:

```yaml
---
source: forge # provenance; core skills ingest instead of re-asking
forge_version: "0.2.0" # contract version, for tolerance on older specs
slug: <kebab-slug> # disambiguates two specs in one repo
verdict: GO | GO_PRUDENT | NO_GO # forge:recon critique verdict
score: 0-100 # recon composite score
red_ocean_score: 1-10 # differentiation aggressiveness driver
---
```

The body carries the **18 load-bearing recon variables** (the interface's payload), the **winning design** (chosen `forge:design-prompt` variant), and the **critique verdict** (`forge:critique` findings). The 18 variables, named:

- **Business (10)**: `positioning_statement`, `primary_persona` (`.title` + `.context`), `pain_severity`, `current_solution`, `top_buying_objections`, `competitive_advantage`, `main_competitors`, `price_point` (+ `pricing_justification`), `primary_kpi`, `decision_timeline`.
- **Visual identity (8)**: `emotional_promise`, `brand_archetype`, `signature_moment`, `motion_personality`, `density_target`, `aesthetic_axes`, `inspiration_refs`, `vocab_pro` (+ `vocab_banned`).

**Ingestion rule** (core skills): when a `source: forge` spec exists, **verify and fill the gaps — never re-ask what it already answers**. A partial spec (recon without critique, or a missing field from an older `forge_version`) is ingested for what it has, with the missing pieces listed as the only open questions. Two specs in one repo are disambiguated by `slug` / date.

`void-brainstorm`, `void-plan`, and `void-ticket` each honor this rule (see their SKILL.md "Ingesting a forge spec" note). The forge side of the contract lives in `voidcorp-core/forge` (forge#4).

## Dependency direction

```
cli  →  core  ←  packs
```

- `cli` depends on `core` (for the install logic, version manifest)
- `packs` depend on `core` (for shared modules / skills they extend)
- `core` depends on nothing inside the repo

### Standard package-boundary check

`pnpm boundaries:check` invokes dependency-cruiser 18.9.0 directly with
`dependency-cruiser.config.json` and its `err-long` reporter. A violation returns
nonzero with its rule, importer and target. `pnpm verify` and the existing CI
`validate` job run it immediately after `pnpm build`: the Next.js `/result`
import must resolve through the monorepo pack's compiled public export.

The command starts at `packages/*/src`, `packages/packs/*/src` and `apps/*/src`,
including tests. It checks core independence, packages not importing apps, and
unresolved imports. Private source and compiled paths are forbidden across the
explicit API boundaries of hook-runner, mission-engine, void-machine,
pack-monorepo and pack-nextjs. Their exported roots and subpaths remain public;
hook-runner's exported `src/index.ts` is deliberately accepted. Imports within
the same package remain internal. These entrypoint allowlists follow those
packages' `exports`; update them with a changed public contract.

Resolution uses the CLI tsconfig compiler options and ESM `import`, `node` and
`default` export conditions. Type-only dependencies are included. External
`node_modules` implementations are not followed. Compiled export resolution
and source traversal are distinct: this is not a full runtime graph, a typecheck,
a check of calculated imports, or proof for other export conditions. Root tests,
scripts and Markdown are not entry roots. It does not enforce package-name
syntax for an otherwise public relative import, or a global cycle policy.
Biome continues to own declared dependency checks.

The analyzer uses the existing root TypeScript 6 wrapper and its classic API;
it does not certify TypeScript 7 syntax support. Package compilers are unchanged.
Installation lifecycle integration tests live with CLI installation code, keeping
core independent without exempting tests from the boundary check.

### Monorepo guidance ownership

The monorepo pack ships three skills. `void-package-extraction` owns the decision
to create, extend, extract or fold back a workspace package. It absorbs the former
`void-service-package` boundary judgment; core standards own API design, domain
ports, pure logic and testing. Neither the skills nor the injected module impose
a directory topology or a five-file service scaffold.

`void-dependency-direction` owns workspace import judgment and names the limits
of the repository controls above. `void-turbo-pipeline-tuning` applies only to
projects already using Turbo. Consumers retain their own manifests, compiler,
linter and build graph; installing the pack does not install these checks.

Both `service-package` and `void-service-package` resolve directly to
`void-package-extraction` in the historical-name register, without native aliases.
The existing receipt transaction removes only obsolete files whose SHA and mode
still match. Modified retired copies stay present and are reported, then leave
the new receipt. A still-delivered owned file follows the separate restoration
contract. No installed consumer is changed by editing this source catalogue.

## apps/ (surfaces)

`apps/*` contains private, unpublished applications that may depend on packages,
never the reverse. The graph studio has been retired.

The former `apps/eval-harness` workspace has been retired. Its directory now holds
[optional native scenarios and historical reports](../apps/eval-harness/README.md),
without an execution/scoring/reporting engine or campaign. Manual checks do not
provide the removed repeated A/B comparison. Product mission/review/worker tests
remain the behavioral authority for those retained contracts.

## React guidance and accessibility ownership

The React pack has three skills: RSC import boundaries, form interaction and state ownership.
Core `void-accessibility` owns semantics, labels, keyboard, focus, contrast, targets, movement
and rendered accessibility evidence. It replaces the pack's duplicate accessibility checklist.
Form-error focus remains in `void-form-pattern`; navigation orientation belongs to the actual router journey.

Both historical accessibility-check names resolve directly to `void-accessibility`.
The existing receipt-backed installer removes an intact owned retired copy even with React enabled.
Changed bytes or permissions are preserved and reported; unowned neighboring skills remain untouched.
The surviving skill is delivered from core on Claude and Codex. The retirement register neither
proves ownership nor performs migration itself.

The pack's two hooks retain their limited lexical behavior. Framework builds own transitive
server/client isolation; configured JSX lint, rendered axe and interaction checks provide distinct evidence.
No React application, runtime dependency or consumer build is supplied by these prose skills.
See the [retirement audit](plans/skill-audits/void-accessibility-check.md) for coverage and limits.

## PostgreSQL and Drizzle guidance ownership

Core `void-migrations` owns compatibility, constraints, index execution, bounded backfills,
rollout order and migration verification. Its concise Drizzle section identifies the installed
ORM/Kit/driver and migrator, preserves dev application before tests, and separates production
approval. Editing generated SQL does not remove a transaction imposed by the migrator.
Static Squawk diagnostics do not prove execution, locks, backfill completion or rollout safety.

The server pack no longer ships `void-drizzle-migration-safe`. Both historical names point
directly to `void-migrations` in the reference register, not through a native command alias.
The receipt-backed installer removes unchanged owned copies with the server pack active;
changed content or permissions survive and are reported. Claude and Codex receive the core
replacement, retain the other server skills, and preserve local neighbors and checkpoints.
No new migration runner, dependency, production execution or consumer activation is introduced.
See the [consolidation audit](plans/skill-audits/void-drizzle-migration-safe.md).

## Jobs and webhook guidance ownership

Core `void-async-safety` owns execution choice, durable responsibility, retries, concurrency
and recovery. Its webhook example uses the existing Next pack `withWebhookSafety` contract;
verification, durable stores and business idempotence remain consumer responsibilities.
Provider-specific signature, acknowledgment and retry differences remain conditional guidance.
A received key, an in-progress claim, completed processing and durable acceptance are distinct.

The server pack no longer ships `void-background-job-pattern` or `void-webhook-handler-pattern`.
Their bare and prefixed historical names point directly to `void-async-safety` in the existing
register. These are reference replacements, not native command aliases. Receipt-owned unchanged
copies retire with pack-server active; modified bytes or permissions, neighbors and checkpoints
survive. Claude and Codex receive the core owner and remaining server skills on repeated installs.

No job/cron wrapper, SDK, storage backend, outbox dispatcher or new runtime logic is added.
The Next wrapper and its tests, including the canonical documented example, remain unchanged.
The server pack retains three skills after the server-testing consolidation below; their reductions are separate work.
See the [consolidation audit](plans/skill-audits/void-async-safety.md#2026-12-09--p36b-jobs-and-webhook-consolidation).

## Server-module testing guidance ownership

Core `void-testing` owns faithful doubles, isolated logic and distinct integration evidence.
Its conditional server/client section replaces the server pack's testing tutorial. Vitest owns
alias resolution; React documents asymmetric marker exports; the actual framework build owns
server/client isolation. A test alias is restricted to the failing marker and affected test
project. It never certifies a framework build or enables a global double alias by default.

Both historical testing-server-modules names point directly to `void-testing` in the reference
register. The existing receipt-backed installer removes unchanged owned copies with pack-server
active. Modified content or permissions survive and are reported; neighbors and checkpoints
remain intact. Claude and Codex receive core testing and the three surviving server skills,
including after repeated installation. No runtime mechanism, SDK or consumer build is added.
See the [consolidation audit](plans/skill-audits/void-testing-server-modules.md#2026-12-09--p36c-consolidation-into-core-testing).

## Security skill dependency and retirement

`void-security` owns everyday boundary defaults, confidential credential operations
and the Void constraints around requested audits. Its full-audit method depends on
Cloudflare's external `security-audit` skill and companion files, declared through
portable `compatibility` and `metadata` frontmatter. `.source` records provenance.
Neither declaration installs that dependency nor proves its current availability.
The skill requires checking actual provider and files before a full audit; automated
external setup and presence checks belong to the approved phase 6 setup work.
The strict `harness.yaml` schema and runtime installation engine remain unchanged.

Both former prefixed Void security skills resolve directly to `void-security` in
the source-reference replacement register. This register is historical vocabulary,
not native command redirection or ownership authority. The historical bare
`security-audit` alias does not identify a current external installation as Void.
Receipts govern cleanup: unchanged owned copies retire, modified copies and
unowned neighbors remain. The runtime delivery test covers both predecessors,
repeat installation, and an external `security-audit` neighbor on Claude and Codex.
Phase 6 must preserve provider identity when checking that external dependency.

The existing `void-machine security scan` command still owns scanner execution,
authorization and incomplete-result handling. This skill fusion removes no scanner
or enforcement control. The historical coverage matrix is reconciled in phase 2.13.

## Retired graph and audit surfaces

The graph kernel, studio, ProjectGraph API, graph/audit/why commands and their
exclusive generated artifacts are removed. No replacement topology or automatic
impact engine is introduced. Use repository search, Git, compiler, linter and
applicable tests for their respective purposes; these are not equivalent to the
removed graph analysis. [Public API migration](../packages/cli/README.md#graph-audit-and-score-retirement)
includes the removed `@voidcorp/harness-graph/project` export.

The Projects UI and project discovery remain. `lib/ui/auth.ts` owns its existing
process-local token/cookie exchange; `lib/ui/server.ts` owns the unchanged CORS
and response security headers. `harness-manifest.ts` owns `EnforcementTier` and
validates the existing skill manifest. Runtime adapters read canonical journals
directly through the hook-runner's `readMissionJournals` export.

## Mission event journal (`.void/machine/runs/<mission-id>/events.jsonl`)

### Deterministic mission planning

Before runtime orchestration, `@voidcorp/mission-engine` compiles bounded ticket, diff, stack,
policy, profile, and specialist-catalog values into an explained risk classification, complete pass
and specialist applicability matrices, and a canonical DAG. The package remains pure: YAML,
filesystem confinement, Git inspection, stack detection, and native agent materialization stay in
the `voidmachine` CLI shell.

Policy precedence is `core < profile < organization < project`. Overrides are monotonic by default;
weakening requires a visible, approved, expiring waiver. The compiler rejects unresolved conflicts
and gives every quality-floor pass an initial state plus an input hash. `planHash` excludes only the
observation timestamp. The paths, schema, failure contract, and rollback are documented in
[`POLICIES.md`](POLICIES.md).

The public boundary is:

```text
strict YAML + root-confined files ──> CLI policy loader
                                      │
                                      v
                         pure policy/risk/mission compiler
                                      │
                                      v
              risk + pass/specialist applicability + canonical DAG
```

Every canonical specialist is evaluated. Mission signals and applicable profile/pattern signals
select roles; a complete non-match emits `not-applicable`, while unavailable diff/stack evidence or
a matching degraded profile emits `degraded`. Each decision records the predicate, examined inputs,
reason, canonical mission-input hash, contract version, and classifier version. Schema/SQL evidence
activates Data & Migration, Observability/SRE, and QA. Baseline policy rules activate their
accountable QA and Security specialists even for an otherwise narrow change. CSS activates
frontend/accessibility roles without fabricating data work. PDF is selected only for a PDF input or
deliverable. This specialist-bearing input is mission-plan `schemaVersion: 2`; legacy v1 callers
receive an explicit migration error before catalog access.

Applicable UI work adds a pure fail-closed quality gate after planning. An Experience Designer
attestation must match the current mission input before implementation. After implementation, QA
captures each applicable state at mobile and desktop sizes, and a Visual Craft Director reviews
that evidence in a distinct fresh context. Tests, captures, and the post-build review carry the
current diff hash; a later component or CSS change makes them stale. Craft review identifies
concrete defects against accepted requirements; unavailable browser proof blocks instead of
falling back to LLM-only approval. The gate is exported by `@voidcorp/mission-engine`; browser I/O remains in runtime adapters.

The current Visual Craft Director contract is v4: findings identify concrete defects rather than
require numeric ratings. Its v2 and v3 bytes remain under `contract-history/visual-craft-director/`.
The existing v2-to-v3 migration reads the archived v3 target and still requires an exact installed
v3 agent. It does not reinterpret a frozen mission using v4 or provide automatic v3-to-v4 migration.
New missions use v4. The UI assessment API accepts optional legacy ratings for input compatibility
but bases approval on verdict, independent contexts and current visual/test evidence.

All runtimes now emit one strict, versioned event contract. `@voidcorp/mission-engine`
validates bounded JSON and reduces it without I/O. `@voidcorp/hook-runner` adapts
Claude/Codex hook payloads, redacts content, derives an opaque mission ID and
assigns a continuous per-mission sequence under an exclusive cross-platform lock.

The canonical append-only line contains `schemaVersion`, `seq`, opaque `eventId`
and `missionId`, UTC time, source, dotted kind, subject, correlation and bounded
payload. Attempts, outcomes and Stop therefore share one writer and one ordering.
The writer rejects path escapes and symlinks, isolates a partial tail, uses
user-only modes where supported and never blocks the agent runtime on telemetry
failure. The same generated dependency-free Node bundle also owns the critical
inline/CI enforcement rules. It is rebuilt by `pnpm hooks:build` and gated for
drift before `core-assets` is mirrored.

Runtime adapters and mission/review/worker readers consume the canonical journal.
Historical logs remain on disk; retirement does not prune or rewrite them.
Event capture writes only inside its project.

### Evidence, findings and verdicts

The journal is also the single source for mission quality. A run keeps immutable
metadata in `mission.json`, canonical events in `events.jsonl` and optional
redacted quarantine copies under `quarantine/`. Findings, resolutions,
exceptions and evidence are event kinds, not independently mutable ledgers.
Separate `findings.jsonl`, `evidence.jsonl` or UI summaries may exist only as
rebuildable projections.

Command evidence records redacted argv, exit code, start/end/duration, producer,
source, confidence, bounded output, affected file nodes, input hash, diff hash
and typed dependency hashes. `canonicalJson` sorts object keys recursively before
SHA-256 sealing. The checksum proves canonical integrity and detects corruption;
it is deliberately not described as a signature against a user who controls the
local machine.

The pure verdict reducer compares only declared dependency hashes. A changed Git
worktree invalidates diff-dependent evidence without invalidating an unrelated
proof. Open non-waivable blockers remain blocking; accepted waivers yield
`shipped-with-exception`, never `verified`. Missing/stale proof yields
`unverified`; malformed, duplicate, cross-mission or integrity-broken input
yields `degraded`. The projection carries no evaluation timestamp, so replay of
the same journal and dependency context is byte-for-byte deterministic.

### Team review controller

`packages/mission-engine/src/orchestration/` owns the provider-neutral ticket cycle. The controller
consumes the canonical mission plan and event stream; it never launches a process or writes a file.
One lead writer owns implementation and every correction. Normal dispatch admits that writer
without a compulsory preparation panel or an empty preparation correction. Existing professional
passes in `void-implement` select native advice for a concrete risk or unresolved question;
baseline/profile applicability is not an automatic admission gate. This advisory selection is a
workflow judgment, not a canonical CLI risk assessment or a new optional-advice API.

The controller retains canonical specialist IDs, contracts, event readers and explicit recovery
receipts. Historical preparation PASS results and requested-only rounds do not require revalidation
to start implementation. They remain history, never approvals for a new input identity. Genuine
unresolved findings and author-owned proof obligations retain their correction/evidence routes;
stale findings stop with diagnostics instead of disappearing or causing an empty correction.
An authentic preparation invocation started before the first implementation request can finish as
advice afterward. A new preparation invocation after that boundary refuses; late advice cannot
satisfy final code review. No history, consumed budget, or uncertain external effect is reset.

Preparation hashes remain readable for explicit legacy recovery and obligation integrity.
Post-implementation review retains its exact committed subject, base, acceptance criteria and
contracts. Significant changes invalidate final review. Advisory users must revisit a question
when its brief, cited artifacts, boundary or risk changes; the CLI does not claim to automate that.

Controller records created with a ticket bind the initial Git commit into their version 2
integrity envelope. Post-implementation review compares that fixed baseline with the working
tree, so staging or committing unchanged content preserves review identity. A bounded raw patch
digest participates in review hashes independently of routing; editing an already changed path
invalidates its reviews. The same captured patch supplies the specialist context, after redaction.
Only controller-owned `.void/machine/**` evidence is excluded: tracked project rules and hooks
remain review inputs. New files must be staged before review, and encoded binary patches are
refused before dispatch because text redaction cannot protect their payloads. Missing or unrelated
baselines and unavailable bounded Git output refuse review explicitly. Legacy version 1 records
remain readable for history and preparation, but cannot pass post-implementation dispatch without
an anchored subject; preserve that history and start a new mission instead of rebinding old proofs.
This is a Git reference in the existing execution register, not a second session checkpoint.
Git semantics: [diff against a commit](https://git-scm.com/docs/git-diff/2.50.0),
[ancestry validation](https://git-scm.com/docs/git-merge-base/2.50.0).

Interactive runs prefer the runtime's native subagent primitive. Headless certification launches a
fresh native role session directly when parent-to-child delegation cannot prove an attributable
completion: Claude selects the installed project agent; Codex compiles the installed TOML role into
an ephemeral session. Both remain read-only. Codex specialists may use sandboxed commands only to
locate, search, and read repository text; project scripts, builds, tests, package managers,
interpreters, and VCS mutations remain prohibited.

The controller also requires the adapter's effective specialist-runtime capability, independently
of the declared runtime name. Each CLI `RuntimeInspection` produces that capability from native
asset health plus the runtime's enforceable isolation limits. `unavailable` blocks before dispatch.
`degraded` may still run the reviews so their evidence and limitations are observable, and can
finish a valid ticket after the bounded cycle with an explicit degraded controller verdict. It
does not claim the missing runtime guarantee, but it does not discard otherwise valid ticket,
review, and verification evidence. Only `unavailable` is a hard runtime gate; a release or a
high-risk route may still require an available capability explicitly.

Direct and orchestrated invocation share the mission engine's one strict completion parser; unknown
fields or malformed nested evidence are rejected identically. The review reducer accepts each
completion ID and context ID once, checks the stage and planned contract version, deduplicates
findings by concrete evidence, and compares per-specialist input hashes. Completions must be
attributed to the runtime selected at mission start; upstream evidence must precede the first writer
completion and downstream evidence must follow the latest writer completion. A
correction therefore supersedes downstream reviews recorded after the initial implementation but
before the latest writer completion; they preserve the attempted-round history without becoming
malformed evidence, while the sequence-derived next round, fresh identities, and fresh hashes
remain mandatory for the next review. Inside one implementation boundary, a higher round can retry
only a missing or failed specialist; it cannot replace a completed review or erase its findings. The
loop is capped at two rounds. Missing input
hashes, missing or mismatched contract versions, malformed, wrong-role, duplicate, timed-out, stale,
or degraded specialist evidence cannot produce `verified`; persistent blockers end `blocked`.
`void-implement` is the human-readable conductor. It obtains the applicable IDs from
`void-machine mission dispatch`; it never owns a local role list. The CLI compiles a fresh canonical
plan at controller-owned mission start, persists an integrity-bound minimal routing snapshot, and
materializes only the controller's next action. Pre-implementation hashes stay bound to that
snapshot; post-implementation hashes follow the current diff. Codex consumes each envelope with
native `spawn_agent`; Claude Code with native `Agent`.

`void-machine mission` exposes the operator lifecycle:

- `start --title ... --ticket ... [--mode team|fortress]` creates the
  controller-owned run and binds its canonical ticket path, ticket-content hash and routing
  snapshot; it derives runtime identity from the native session environment, with Codex markers
  taking precedence over Claude's `CLAUDECODE=1`, and degrades an unattested shell. The shorter
  form remains available for evidence-only missions;
- `dispatch --id ...` reloads that bound ticket, refuses changed content, and returns the exact
  next controller action and, only for
  `invoke-specialists`, every deterministic envelope with its contract version and current input
  hash; callers cannot inject a stage, round, runtime, or role list;
- `specialist-event --id ... --status started|completed|failed --input ...` validates one bounded
  lifecycle transition against the prior request/start, rejects secret-bearing content, and
  records it idempotently without retaining prompts or raw model output;
- `writer-event --id ...` consumes the controller's pending writer-action receipt, deriving the
  single lead writer and round rather than accepting either from the caller;
- `close --id ... --reason interrupted|abandoned` records an explicit terminal boundary for
  unfinished work; controller `complete` and `stop` actions close automatically. A preparation
  `await-evidence` action remains blocked and open for its authorized author response; see
  [preparation recovery](BOUNDED-REVIEWS.md#preparation-waiting-for-evidence);
- `resume --id ... [--json]` replays the durable journal, records one resume
  checkpoint, and returns the next safe action without dispatching a proven
  side effect again;
- `verify --id ... -- <argv...>` executes with `shell:false`, captures a redacted
  bounded proof and returns the current verdict; `--shell` is explicit;
- `inspect --id ... [--json]` recomputes the current Git diff and exits non-zero
  unless the verdict is shippable;
- `archive --id ...` writes an explicit `.jsonl.gz` snapshot only for
  `verified` or `shipped-with-exception`;
- `prune --older-than ...` is a dry-run unless `--apply` is supplied and removes
  only runs that already have an archive.

### Harness learning loop

Hooks enforce concrete rules; skills conduct workflows and agents supply bounded
independent judgment. Requested evaluation uses `void-learn` and actual evidence.
No usage aggregation or automatic retirement proposal engine remains.

### Modes, budgets, and recovery

Mode selection is a pure contract over the canonical plan. `fast` is accepted only for explicit
low risk and retains the same evaluated and required passes as `team`; it removes only optional
redundancy. Unknown or medium risk promotes to `team`. Any high-risk predicate promotes to
`fortress`, which adds threat modeling, an independent adversarial security review,
rollback/recovery proof, safe DAST when executable, and a second proof for critical invariants.
These assurance requirements overlay the core pass policies; they do not weaken or duplicate the
bundled `policies/*.yaml` rules.

The budget reducer accepts cumulative, sourced observations. Crossing 70% drops unloaded context,
90% reduces optional redundancy and favors still-valid proof, and 100% pauses work. A jump emits
every crossed transition once. Unknown cost stays `unknown`, never zero, and the reducer carries
the mandatory pass set unchanged through every state.

Recovery is event-sourced and bounded. A transient failure gets one reduced-context retry, then a
same-tier replacement. Sequential fallback is legal only when independence is declared
non-essential; otherwise recovery blocks. Side-effect adapters receive a stable idempotency key and
current input hash, then must append `side-effect.completed` with both in its receipt. On resume, a
valid fresh receipt yields only a logical finalization action; stale, malformed, or conflicting
receipts and partial event streams fail closed. The
mission engine remains I/O-free, while `mission resume` is the filesystem adapter that appends at
most one `mission.resumed` event for the current non-resume checkpoint.

Autopilot progress and CI effects use the same boundary. The core classifies an effect as provider
deduplicated, machine-reconciled, or non-idempotent; adapters report observations without exposing
provider vocabulary to the core. An exact integration SHA is required for every required check,
while missing, stale, pending, or failed observations stop the proof rather than becoming green by
default.

Unanswered human waits use a persisted virtual-time policy. The recovery reducer fixes a 15- or
20-minute deadline before waiting, accepts at most three distinct reversible hypotheses, and makes
rollback evidence mandatory for completion. Clock rollback, unsafe permissions, repeated
hypotheses, and failed rollback are terminal blocked states.

Autopilot specialist panels belong to the orchestrator. The CLI plan marks
`panelProvider: "orchestrator"` and supplies the selected envelopes; the runtime fans them out in
fresh contexts before the ticket writer starts. Verdicts retain their `inputHash`, correction
rounds are bounded at three, and a worker must return the panel record without dispatching one from
its worktree. Claude's Workflow adapter and Codex's native-subagent adapter consume this same
contract.

`mission resume` reports `active`, `complete`, `waiting`, `blocked`, or `degraded`. `active` and
`complete` exit 0; all other recovery states exit 1 because no safe forward action completed.
Invalid arguments exit 2. Filesystem, schema, and journal failures use the existing structured
`MISSION_*` error envelope and exit 1. `--json` returns the decision plus whether this checkpoint
created a new `mission.resumed` event.

Invalid journal lines are preserved for forensics and copied once, redacted and
bounded, into quarantine; they are never silently repaired. Runtime journals and
archives are local artifacts ignored by Git. There is no automatic retention or
network upload.

## Skill manifest and factual status

The installer reads `harness.yaml` metadata. The existing strict manifest validator
owns required owner/runtime fields, enforcement tiers and supported metadata;
it remains independent of graph derivation and frozen certification artifacts.

An optional `claude:` block declares Claude Code execution fields (`context: fork`, optional
`agent`). The Claude installer appends them to the installed `SKILL.md` frontmatter; the source,
the Codex copy and the plugin channel keep the specification fields only. A skill is forked only
when it carries a task whose result alone matters; a skill of rules never is. See the decision
on Claude execution fields.

`void-machine status` inspects the detected runtime adapters and installation
receipt at the resolved installation root, including when invoked from a linked
worktree. It reports installed version and runtime installed/wired/fired/observed
facts, preserving `unknown` observations. Freshness remains advisory. The current
snapshot at `.void/machine/status.json` uses schema version 2 with `generatedAt`,
`installedVersion` and `runtimes`; a failed write is reported as render-only.
No score, capability lifecycle or score history is produced. Existing history is
never pruned by status. Doctor retains its concrete installation diagnostics.

## `.void/` ownership: declared, derived, observed

The path-specific ownership above answers what deleting a path costs and what
git does with it. It
covers all four materialized directories rather than `.void/` alone.
`VOID_OWNERSHIP` stays the single source, as above.

Three decisions built this, in order, and the log is append-only so each records
what was true when it was taken: `void-layout-ownership-split` (observed state
moves off the top of `.void/` into a subdirectory of its own; it classified
`derived` and deliberately left it tracked), `exact-rehydration-manifest` (the
manifest and `hydrate`, which supplied the guarantee the next one needed), then
`derived-content-is-not-committed` (which took the alternative the first had
deferred). That subdirectory was later renamed `machine/`, and the derived half
was temporarily given its own `installed/`. Philosophy now lives beside project
doctrine with its distinct manifest ownership explicit. **This page carries the current state;
the records carry the reasoning at each step.**

| class | what it means | examples | git |
| --- | --- | --- | --- |
| `project` | the project authors it; the harness never overwrites what the project wrote | `.void/config.json`, `.void/PROJECT-DOCTRINE.md`, `.void/program.md`, `.claude/settings.json` | tracked |
| `derived` | `void-machine init` re-materializes it from the harness assets | `.claude/skills/`, `.claude/agents/`, `.agents/skills/`, `.codex/agents/`, `.void/PHILOSOPHY.md` | ignored, per receipt |
| `observed` | this machine's history; meaningless in another checkout | `machine/runs/`, `machine/cache/`, `machine/receipts/`, `machine/status.json`, `machine/retired/*.jsonl` | never |

`.void/PROJECT-DOCTRINE.md` is the one `project` file `init` may rewrite, and only
in the single state where rewriting takes nothing from anybody: its bytes still
match the install manifest's record of what a previous install wrote, which
proves the project has never written in it. Every other state preserves the file,
including a missing or unparseable manifest — silence is not proof that nobody
edited it. The installed file is a stub on purpose, because `CLAUDE.md` imports
it with `@` into every session; the long form it points at lives in
[`docs/PROJECT-DOCTRINE-FORMAT.md`](PROJECT-DOCTRINE-FORMAT.md), which nothing
loads. See the update-refreshes-an-untouched-project-doctrine decision.

The map covers all four materialized directories (`.void/`, `.claude/`,
`.agents/`, `.codex/`), not just `.void/`: left unclassified they were tracked by
default, which is 126 files and roughly 1.2 MB of vendored prose per consumer
repository, rewritten whole on every version bump and in every review diff.

**Observed state lives under `.void/machine/`**, so the ignore rule is a single
line with no `!` exception and stops needing maintenance: a new runtime artifact
is born inside `machine/` and no ignore file has to learn about it. `init` writes
the marked block; `update` migrates a project off the previous layout, renaming
`state.json` to `status.json` and filing the streams nothing reads any more under
`machine/retired/`, and never overwrites a destination that already holds data;
`doctor` proves the result with git (`check-ignore` + `ls-files`) rather than
trusting that the block is present — an ignore rule has no effect on a path that
was already tracked.

Proving the *declared* path is not enough, which the `void observed` check exists
to close. A project can ignore `.void/machine/` and still leak, because the hook
bundle it actually runs may be an older one: the published bundle writes to
`.void/outputs/` on every session, and that path was covered by no rule at all
until 2026-08-17, when an untracked session log came one `git add .` away from
being committed in this very repository. So the check walks every path observed
state can land in — the current directories plus each observed entry of the
ownership table at its pre-split location — and asks git about each one that
exists on disk. A path absent from the project is never reported, or the check
would fire everywhere at once and teach its reader to skip it; a path the project
is supposed to commit (`.void/` itself, `.void/hooks/`, `.codex/hooks.json`) can
never be reported, because ignoring those breaks every fresh clone. What git
could not be asked about reports `unknown`, never `fail`.

An entry at the top of `.void/` that the map does not know answers `project`.
`machine/` is a **closed set** — every observed writer in the harness writes
inside it — so a stranger at the top cannot be harness telemetry, and the failure
of guessing wrong would be `doctor` telling a project to untrack its own data.

**Two derived paths stay tracked**, and the line between them is *what happens
when the file is absent from a fresh clone*:

- `.void/hooks/` is named from `.claude/settings.json`, which is `project` and
  therefore committed. Ignoring the runner while keeping the reference gives a
  clone a settings file pointing at a missing file, and every tool call fails.
  That is also why it stays at the top of `.void/` rather than moving into
  a blanket ignored directory. Ownership and tracking are decided per path.
- `.codex/hooks.json` **is** the Codex safety floor. Absent, the floor is simply
  not there — a silently weaker clone, the worst of the three states.

Everything else in the class degrades gracefully: fewer capabilities until the
next `hydrate`, nothing broken. So: **what breaks stays, what degrades goes**
(`DERIVED_LOAD_BEARING`). What makes this safe rather than merely tidy is that
`hydrate` restores the ignored content from the manifest and **proves** it —
see "Exact rehydration" below.

Staying tracked is a declaration, and a declaration is not a proof either. The
`void kept` check is the mirror of `void ignore`: it asks git about each path the
harness declares a clone cannot start without — the project-owned half of
`.void/`, the install manifest, `.claude/settings.json`, and
`DERIVED_LOAD_BEARING` — and names the rule that wins when one is hidden. A
project carried, years older than the harness and higher in its `.gitignore`,

```
.void/*
!.void/PROJECT-DOCTRINE.md
```

and git does not descend into an excluded directory, so that rule beat everything
the managed block declared below it. That clone had no `config.json`, no
`install-manifest.json` and no `.void/hooks/_void-hook.mjs`, while a committed
`.claude/settings.json` named seven hooks pointing at the last of them: the
enforcement floor had stopped applying, and the check that should have said so
was reading the lines of an ignore file rather than asking git whether they won.
`init` reports the same finding at install time, where the paths have just been
written; it reports rather than refuses, because `.gitignore` beating
`info/exclude` is the correct precedence and a project rule is not an error.

Two measured properties hold the check up. `check-ignore -q` answers *ignored*,
where `-v` answers *a pattern matched* and exits 0 on a **negation** — reading
`-v`'s exit code would report every rescued path as hidden, so `-v` is asked only
afterwards, to name the rule. And a **tracked** file is never reported as
ignored, so "ignored" here already means "ignored and not in the index", which is
the only harmful state.

An ignore rule has no effect on a path already in the index, so an existing
project needs an explicit untrack. `void-machine update --untrack-derived` does
it in one command — files stay on disk, the index forgets them. It is opt-in and
never implied: rewriting a project's index is the project's call, not a side
effect of updating. `doctor` reports the count as **advisory** (nothing is
broken) with that command as its fix.

## Consumer analyzer diagnostics

`doctor` and a successful bundled `init`/`update` inspect the installation's
attested files against project analyzer configuration. Installation advice runs
once after publication, so a first install and Codex-only installations use the
same manifest/receipt evidence as later health checks. Diagnostics never edit
project configuration or execute it.

The ownership reader is shared with Git hygiene, but the policies differ: lint
also considers load-bearing `.void/hooks/` scripts that Git must retain. Only
present analyzer-relevant files classified as derived are considered. Co-owned
configuration and project-authored neighbors remain in project scope. Reports
count exposed assets and show at most five examples with file-specific repair
suggestions; they never recommend excluding an entire shared runtime directory.

Biome inspection retains the bounded plain-JSON/local-extends resolver and checks
`files.includes` separately for each file. Knip inspection supports plain JSON in
its standard config locations or `package.json#knip`, with unconditional `ignore`
and `ignoreFiles` arrays. `ignoreFiles` suppresses unused-file findings only, so it
does not prove exclusion from all analysis. Executable configuration, workspaces,
other Knip options, mode-specific patterns and unreadable evidence report unknown
and request manual inspection. These are conservative static configuration
checks, not execution of an analyzer or proof of every invocation's effective scope.
See [Biome configuration](https://biomejs.dev/reference/configuration/#filesincludes)
and [Knip configuration](https://knip.dev/reference/configuration).

## Exact rehydration: the manifest and `hydrate`

`.void/config.json` cannot answer "which bytes". `core` is a caret RANGE, and
`init` materializes whatever assets the running CLI carries, so two checkouts of
one commit can legitimately hold different harness content with nothing reporting
it. `.void/install-manifest.json` closes that gap.

| artifact | class | says |
| --- | --- | --- |
| `.void/machine/receipts/install-v1.json` | `observed` | what THIS MACHINE installed |
| `.void/install-manifest.json` | `project` | what THIS PROJECT expects |

Same shape, opposite lifecycles — the ownership axis applied one level up. The
manifest carries an **exact** version plus a sha256 per file, is written by `init`
into the same transaction as everything else, and is committed.

`void-machine hydrate` restores from it under two rules:

1. **It refuses to run unless the CLI is the version the manifest names**, and
   prints `npx <package>@<version> hydrate`, where `<package>` is the name that version
   was published under (`packageFor` in `packages/core/src/data/identity.json`: a rename
   does not move old releases). It does not fetch that version:
   `npx` already selects versions, and doing it inside the CLI would buy a network
   surface and a class of partial failures for nothing. Silently hydrating with
   whatever is installed is the exact drift the command exists to prevent.
2. **It verifies every restored file against the manifest and exits non-zero on
   drift.** "Hydrated" is a proof, not a claim.

Materialization stays `init`'s job — `hydrate` calls it — so the restore can never
diverge from what an install produces. A harness asset edited by hand stops the
proof: the install transaction refuses to overwrite a file it no longer owns,
which is the right default, and `hydrate --force` is the deliberate override.

`doctor` reports the same fact without repairing: assets matching the manifest,
drift (a failure, with the pinned hydrate command), an unreadable manifest (a
failure), or no manifest at all (advisory — a project runs fine without one, it
just cannot prove another checkout got the same bytes).

## .void/config.json (consumer-side)

Generated by `void-machine init`. Lives at `.void/config.json` in the consumer project.

The `packs` field pins the **marketplace plugins** that were enabled, keyed
`@voidcorp/<plugin-name>` (the plugin name, e.g. `harness-nextjs`, scoped under
`@voidcorp/`), each mapped to the version it was pinned at. These are plugin
references, not npm package names: the npm packages are `@voidcorp/pack-<stack>`,
the plugins they pair with are `harness-<stack>`. `doctor` reads this field for marketplace installs to
detect version drift against the marketplace HEAD. `check` follows the update
channel: an explicit receipt wins; without a receipt, a manifest selects the
bundled channel, otherwise legacy marketplace behavior applies. Bundled checks
compare the receipt version (or the clone's valid manifest version) with npm,
never stale plugin pins. Unreadable version evidence or registry failures remain
unknown. An existing damaged receipt without a manifest cannot prove a legacy
marketplace install: `check` reports an unknown channel without a remote version
lookup. A valid manifest still supplies the bundled fallback. Ordinary bundled
checks need no marketplace access or `gh` authentication;
`--doctrine` explicitly retains the marketplace doctrine comparison. Neither check
rewrites pins, and remedies from linked worktrees name the installation root.

```json
{
  "core": "^0.5.4",
  "packs": {
    "@voidcorp/harness-nextjs": "^0.5.4",
    "@voidcorp/harness-monorepo": "^0.5.4"
  },
  "stack": {
    "packageManager": "bun",
    "testRunner": "vitest",
    "e2eRunner": "playwright"
  },
  "paths": {
    "business": ["src/**", "apps/*/src/**"],
    "tests": ["src/**/*.test.{ts,tsx}", "apps/*/src/**/*.test.{ts,tsx}"],
    "spikes": ["scripts/spike-*", "apps/*/scripts/spike-*"],
    "serverActions": ["src/app/(api|actions)/**", "apps/*/src/app/(api|actions)/**"],
    "contracts": ["src/lib/contracts/**", "apps/*/src/lib/contracts/**"],
    "e2e": ["tests/e2e/**", "apps/*/tests/e2e/**"]
  },
  "modes": {
    "tdd": "auto"
  }
}
```

Skills and hooks read this file to adapt to the consumer's conventions without hardcoding.

Fresh installs seed both root `src/` applications and `apps/*/src/` applications,
regardless of package manager, from the shared `DEFAULT_PROJECT_PATHS` contract.
The TDD runner uses those same business and spike defaults when optional config
is absent or unreadable; missing paths, unsupported values and lists without
strings also use these defaults. It does not widen to arbitrary nested `src/`
directories. Test files, declarations, generated files
and configured spikes retain the TDD rule's existing exemptions. The business
and spike matcher supports `*` and `**`; use an array for alternative roots,
not braces or extglobs. The other seeded paths remain skill configuration.

An existing readable config is project-owned: `init`, `update` and `--force`
preserve its explicit string or array paths, including the previous
`"business": "apps/*/src/**"` default. That exact value does not prove consent to
broaden enforcement. For an existing mono-app, explicitly amend
`.void/config.json` to `"business": "src/**"`, or to the two-root array above if
both layouts are wanted; review the associated paths at the same time. No
consumer file is automatically migrated. These defaults change TDD scope, not
TypeScript compiler settings or the separate static guards.

## TypeScript guidance ownership

`void-functional` owns state unions, typed errors, absence, assertion guarantees
and exhaustiveness judgment. `void-domain-driven-design` owns meaningful domain
brands. The strict preset in `pack-monorepo` owns compiler options; the project's
configured linter owns syntax checks. A consumer must actually extend the preset
and invoke its checks. The repository's Biome configuration is not installed there.

The source catalogue retires `void-typescript-strict`. Both historical names,
`typescript-strict` and `void-typescript-strict`, point directly to `void-functional`
in the retired-name register. This supports diagnostics and reference validation;
it does not create native runtime aliases. Invoke the replacement by its own name.
An update removes receipt-owned obsolete files only when unchanged, and preserves
modified copies. Those copies can still be discovered until the user resolves them.
No installed consumer is migrated by this source change.

## Versioning

Lockstep: one number governs the CLI, the runtime npm packages, and the
marketplace plugins. Release Please owns version updates (see RELEASING.md).
Changesets were removed in v0.5.4 because independent per-package versions
contradict the lockstep model.

- **patch**: bug fix in a skill / hook, documentation, attribution updates
- **minor**: new skill, new hook, new pack
- **major** (or any pre-1.0 minor): breaking change in a skill's contract (renamed front-matter, removed flag), CLI interface change, restructured `.void/config.json`

Every package shares the same number. The CLI displays the active version on `doctor`.

## CI gates

Implemented today in `.github/workflows/ci.yml` (all block the PR on failure):

| Gate | What it runs |
|---|---|
| Shell syntax | `bash -n` on every hook |
| Manifest ↔ disk | fails if `plugin.json` wires a `hooks/<name>.sh` that does not exist on disk |
| core-assets sync | compares source assemblies with tracked `dist` deliveries without repairing them |
| Publish safety | packs each npm package with pnpm and fails if a `workspace:` specifier survives into the tarball |
| Lint | `pnpm lint` (Biome) over first-party TypeScript |
| Build | `pnpm build` (packs must build before typecheck resolves their exports) |
| Self-host release gate | compiles current sources in isolation; rejects source/receipt/hook/replay drift |
| Skill tests | `pnpm vitest run` |
| Live skill references | `pnpm skills:check-references`, including plugin descriptions |
| Typecheck | `pnpm -r typecheck` |

Maintainer reference checks also inspect descriptions in core, mirrored and pack
`plugin.json` manifests. Explicit `void-` skill names resolve against the live
catalogue; ordinary English prose, pack names and the exact product name
`void-machine` are not skill references. Historical decisions and plans remain
outside this live-description check. The same checker validates prefixed names and
`skills/<name>/SKILL.md` segments in source code, preserving explicit allowances
for retired names, internal identifiers and consumer-owned skills. Repository
search replaces the generated skill-reference inventory.

Paths cited only in prose have no dedicated gate. A worker that encounters a stale
path reports it, searches for the actual target and proposes a correction. An
uncertain destination grants no additional permission. Executable manifest and
installation path checks remain in their existing owners.

Roadmap (documented intent, not yet wired): skill front-matter schema check,
per-hook smoke tests on a sample repo, CLI integration tests on a fresh fixture.
Release Please prepares lockstep releases; the protected release workflow publishes
the validated CLI archive. See [Releasing](RELEASING.md).

## Server-side floor (the void-enforce Action)

Local PreToolUse hooks only enforce the floor on the machine running them — a
cloud agent, a `--dangerously-skip-permissions` run, or any non-Claude author
never sees them. The **void-enforce Action** replays the same floor on every PR,
server-side, so the floor is incontournable regardless of author. It complements
(does not replace) the server-side branch protection `void-autopilot` already
requires.

- `core/enforce/ci-enforce.sh` — the diff driver. Given `--base <ref>`, it walks
  the PR diff (`git diff base...HEAD`), runs the ADDED lines / changed paths
  through the shared Node rules (protected path, secret content, TDD) plus the
  transitional `_checks.sh` boundary predicate, and emits GitHub
  `::error file=,line=::` annotations. It lives under `enforce/` (not `hooks/`)
  because it is a CI tool, not a Claude-runtime hook: that keeps the `hooks/ =
  runtime` boundary honest and keeps the driver out of the 100-LOC hook cap.
- `.github/actions/void-enforce/action.yml` — composite action wrapping the
  driver; resolves the base from the PR context and runs the bundled script.
- `.github/workflows/enforce.yml` — reusable workflow (`workflow_call`) a
  consumer adopts in ≤5 lines (`uses:
  voidcorp-core/void-machine/.github/workflows/enforce.yml@main`). GitHub does not
  redirect `uses:` after a repository rename, so `doctor` reports a call to a
  former slug as broken rather than adopted.
- `.github/workflows/void-enforce.yml` — void-machine's own dogfood, using the
  *local* composite so a check change is validated by the same PR that makes it.

**Fail-closed** is the invariant (the #62-64 class): a missing prerequisite, an
unresolvable base ref, a missing merge-base, or any git error is an explicit red
check, never a silent green. Escape hatch: `.github/void-enforce-allow` lists
path globs the driver skips (each skip logged) — the committed, reviewable
equivalent of the local `VOID_MACHINE_ALLOW_SECRET_EDIT` override, for files
legitimately named like a secret store.
`void-machine doctor` reports (advisory, never blocking) whether a project has
adopted the workflow. It replays sensitive-path and secret-content checks.
Undeclared package imports belong to the project's configured linter, with
its real manifest and alias coverage verified. This Action does not install or
configure a consumer linter. Destructive-shell stays a local runtime guard only — a
committed pattern self-matches the detector/docs/fixtures, a net-negative false
positive for a floor check (see DECISIONS). The project test gate stays the
consumer's own CI (this Action enforces the doctrine floor, not general quality —
it must not double the existing CI).

## Bounded independent review

The existing Mission Engine owns the review state and correction budget; the CLI owns
Git subject observation, receipt ingestion and append-only persistence. Skills describe
the same procedure rather than defining a separate review engine. See
[the bounded review decision](decisions-log/2026-09-19-bounded-independent-review--eb08fcc8-d50a-4574-89da-d5a174f4035d.md).

Risk-specific preparation advice is conditional on a concrete question. One read-only independent
review examines a commit, comparison base and acceptance criteria. Corrections receive
targeted verification, at most two batches, retaining unaffected conclusions and proofs.
Advisories, incomplete responses and transport retries never consume correction budget.
Native context identity is provenance metadata; absent identity alone is not a delivery
refusal when actual independent execution and the review subject remain evidenced.
Unresolved concrete blockers, invalid evidence and missing required isolation still refuse.

Every implementation under `bounded-corrections-v1` requires the canonical
`core:independent-code-reviewer`, including text, documentation and configuration changes.
The existing `profile-base` routing signal includes it even when the initial diff is empty;
these changes need not be classified as code changes. Preparation advice and passing command
proofs never replace its post-implementation receipt. After implementation, a frozen plan
without an applicable post-implementation reviewer produces `stop`: CLI dispatch closes that
episode as `controller-stop`, never `completed`, with a diagnostic directing a new mission
from a compatible plan. Historical plans and journals stay unchanged. Missions without the
bounded policy retain their review semantics, and exploratory missions without an implementation
controller acquire no implementation stage.
