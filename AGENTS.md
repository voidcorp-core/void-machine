# AGENTS.md — void-machine

<!-- void-machine:begin -->

## Void Machine (managed by `void-machine init`)

Shared doctrine active in this project:

- `void` — universal craftsman skills (TDD, TypeScript strict, hexagonal, DDD, ...)

### Doctrine — read at the start of every session

- Read exactly one published universal doctrine under `installRoot`: `.void/PHILOSOPHY.md`. In a linked worktree without its own install receipt, `installRoot` is the main checkout. See [root resolution](docs/ARCHITECTURE.md#two-roots-the-work-tree-and-the-installation). Never substitute working product sources.
@.void/PROJECT-DOCTRINE.md

`PHILOSOPHY.md` is the universal Void Machine doctrine (managed — overwritten on init). `PROJECT-DOCTRINE.md` holds project-specific rules: context, ADRs, in-flight decisions (yours; init never overwrites what you have written in it).

To capture a new rule, just say it ("ajoute la règle…", "always X here", "never Y"). The `void-learn` workflow classifies project-specific vs universal, proposes the wording, waits for your confirmation, then writes. Never silent.

Every skill is invoked by its name: Codex uses `$void-implement`, `$void-tdd`; Claude Code uses `/void-implement`, `/void-tdd` in this locally installed repository. A skill that composes another names it the same way; the syntax is the runtime's, the name is the skill's.

### Resume and autonomous selection

Autonomous selection requires an explicit `.void/config.json` `autopilot` declaration with `schemaVersion: 3` and boolean `enabled`. `enabled: false`, an absent block, an older version, invalid or unreadable config refuses dependent autonomous actions. Historical programmes and checkpoint intentions grant no authority; never migrate consent automatically. On continue/start/resume, read the complete checkpoint and the approved plan linked by the native milestone located through `progress.provider/scope/states`. The scope is an opaque native project-and-milestone locator. Verify actual ticket membership, full criteria, blockers and human holds before selection. Reconcile all engaged tickets, PRs, Git and native workers; do not duplicate uncertain workers or stop independent authorized work merely because several tickets are engaged. Refresh affected observations and use the mutable planned list as intent within the authorized scope, preserving human priorities and assignments. The declared progress provider owns mutable execution state. If provider, scope or plan is unavailable, do not infer remote progress; stop only dependent selection. A specific user request governs its named unit. Human holds, protected paths and deployment promotion remain human. Fetch the complete unit before running `void-implement`. `ResumeBundle` composes checkpoint and Git offline; references and intentions are not authorization or fresh proof.

An authorized merge includes routine local synchronization by the coordinator without asking for confirmation again. Verify the branch, remote, and verified merged commit, then fetch and advance the clean local target branch with `git merge --ff-only` to that commit. Stop on local changes, divergence, or an unexpected remote tip; preserve the work. This does not authorize another remote merge, deployment, history rewrite, or changes to shared Git state by commit-only workers. Runtime sandbox and approval controls still apply; never bypass them.

Use `void-orchestrate` to delegate independent research and substantial implementation when native capabilities permit. Keep intent and decisions with the coordinator; an already delegated writer executes its unit once. Publish observed worker lifecycle events for external presentation tools. Preserve existing permissions, independent review and real invocation evidence.

Run `void-machine doctor` to verify the install.

<!-- void-machine:end -->

> **Published source-checkout floor**: read the installed `.void/PHILOSOPHY.md` from the resolved installation root. Changing source documentation never activates working doctrine.

> **Common instructions**: this file is the shared source. `CLAUDE.md` loads it through a managed block containing the native `@AGENTS.md` import; runtime-specific invocation syntax is stated explicitly here. Edit the owner rather than maintaining a second copy.

You are working inside the **void-machine** repo itself — the meta-repo that produces the harness (Codex + Claude Code) for every VoidCorp project. This file governs work **on the harness**, not work on projects that consume it.

## Vocation and scope

Read `docs/MACHINE-VOCATION.md` when changing cross-domain boundaries. Machine is
Cortex's execution system; development is its first specialty. Keep user intent,
durable personal memory, authorization and final acceptance with Cortex. Reuse
existing mission primitives and proportionate delegation; do not build a competing
global orchestrator or apply development-only controls to unrelated missions.
The current harness and its safeguards remain operational within their scope.

## What this repo is

A **public, MIT** harness installed free and account-free via `npx voidmachine` (the npm package is the primary channel; the voidcorp marketplace is self-hosted in this repo — `.claude-plugin/marketplace.json` lists every plugin as a local subdirectory — as an optional secondary channel; see `docs/DECISIONS.md`). It injects opinionated agent configuration into any project:

- **Core** (`packages/core/`) — universal craftsman skills, agents, hooks, AGENTS.md / CLAUDE.md modules
- **Packs** (`packages/packs/*`) — stack-specific add-ons activated per project
- **CLI** (`packages/cli/`) — install / add / update / doctor commands

## Read before writing

1. `README.md` — vision + target architecture
2. `packages/core/src/PHILOSOPHY.md` — three pillars (safety / performance / DX) + sources
3. `docs/ARCHITECTURE.md` — package boundaries + dependency direction
4. `docs/specs/` and `docs/plans/` — approved designs, and how each was executed

## Resume and selection

Config owns explicit autonomous authority; the native milestone links the approved plan and
owns ticket membership. The checkpoint preserves local observations and planned intentions.
Follow the managed bootstrap above and `void-autopilot` for bounded selection and reconciliation.
Historical programmes remain project-owned files and are not read or rewritten by the runtime.

## Visible mission workspace

For delegated work, follow `void-orchestrate` and `docs/NATIVE-SUPERVISION.md`.
Publish actual worker observations using the contract in `docs/WORKER-LIFECYCLE.md`.
Native runtimes own execution; external plugins own presentation. Preserve real
identities, reports, review receipts, permissions and merge gates. Never duplicate
an agent for display or control an existing surface from the harness.

## Anti-bloat discipline

Eight hard rules. **Any PR violating these is blocked.**

1. **Keep skills concise.** Load detailed references only when useful; split by responsibility, not line count.
2. **One skill = one subject.** A skill that talks about TDD AND mutation testing splits into two.
3. **No responsibility overlap > 30%** between two skills. If detected, fuse or clarify boundary.
4. **Discovery `description` hard cap 250 chars**, for skills and agents. Keep triggers and useful exclusions in discovery; procedure stays in the body. Say first when to use the skill: Claude Code drops the descriptions of the least-used skills beyond 1% of the context window, and Codex lists only the name, which must therefore carry the trigger alone. The listing the model sees has an aggregate cap in `scripts/anti-bloat-check.sh` that only goes down. A skill the model must never start on its own declares `disable-model-invocation: true` and `agents/openai.yaml` `policy.allow_implicit_invocation: false`, both or neither (`adr:d27ece75`).
5. **Focused hooks**, shell or simple TS. Keep injected context concise, diagnostics actionable and shared logic in a sourced, `_`-prefixed library. Preserve syntax and behavioral checks; no line-count cap.
6. **Agents have an explicit scope**. `doctrine-critic` judges code against doctrine — it does not also do QA, design, or shipping (those are their own skills/workflows).
7. **Skill tests pass in CI.** A broken skill blocks the release.
8. **Every skill this harness ships is named `void-<what someone would type>`**, and its `harness.yaml` declares which grammar applies to the part after the prefix, outside portable `SKILL.md` frontmatter. `kind: action` takes the bare verb (`void-plan`, `void-verify`, `void-implement`); `kind: standard` takes the subject it governs (`void-tdd`, `void-observability`, `void-accessibility`). The prefix is not decoration: a runtime resolves skills from several providers, a bare name is a claim on a common word, and the level this harness installs into loses every collision it enters — silently. See the decision on prefixing every shipped skill. Agents, which live apart, take a person you could hire (`solution-architect`, `doctrine-critic`). Prefer bare action verbs and meaningful subjects; review unclear names in context. Technical names, prefix, kind and directory identity are enforced by `scripts/anti-bloat-check.sh`, and every reference is proven to resolve by `pnpm skills:check-references`. Use repository search when renaming a skill. The existing reference checker validates names and `skills/<name>/SKILL.md` paths in code, with explicit allowances for retired names, internal identifiers and consumer-owned skills; no generated register is maintained. A probe naming the `tdd` directory survived the prefix pass and made `init` report sixteen missing native specialists, which is nowhere near the cause; that class of failure is now a red build. That name has exactly one owner: a runtime answers `/<name>` from `skills/<name>/SKILL.md` and from `commands/<name>.md` alike, so a name defined in both is offered twice with two descriptions that drift apart — a command that only restates a skill is deleted, not renamed.

## Sourcing discipline

Depend, do not copy: when an external skill covers a need better, declare that dependency and verify
its presence; retain only Void-specific adaptations.
Keep their provenance and important adaptation rationale in `.source`. Do not copy upstream content.
Folpe approved this amendment through `void-learn` on 2026-12-08; see
[the sourcing decision](docs/decisions-log/2026-12-08-depend-on-external-skills--e253f763-7e78-42d7-908d-93379bcb1102.md).
This source change does not activate a new installed harness.

## Hard rules for any code added to this repo

- Match file naming exactly per convention (`Name.ts`, `Name.test.ts`, etc.)
- Pure helpers: no I/O, no side effects
- No `console.log` in committed code — use the project logger
- No em dashes or emojis as AI-slop filler. Both are allowed where they carry meaning (typographic separators in prose, glyphs in code such as the render layer); just do not sprinkle them decoratively. Not a hard CI gate.
- Read the official documentation of any third-party tool **before** writing its config
- Conventional commits, every message ends with **why**, not just **what**
- A build reads only versioned files. A script named `build-*` or `prepare-*` must never reach for `.void/`, the home directory, or the clock: a published artefact that differs by who compiled it carries their state to everyone. Enforced by `test/builders/inputs-are-versioned.test.ts`

## This repo consumes its own output

void-machine is installed **in void-machine**, through the same `npx voidmachine init` a consumer runs. The enforcement floor that guards a customer project guards this one: write a secret, a `console.log`, an `any` or a `null` here and the write is refused, exactly as it would be in their repo.

What is active here is the **published** harness, not the working tree. That distinction is the whole safety of the arrangement: a rule broken while being developed cannot lock the repo it is being developed in. `.void/hooks/` therefore carries a released bundle, deliberately different from `packages/core/src/hooks/`, and is committed so a fresh clone — or an autopilot worktree — inherits the floor rather than silently losing it. `.codex/hooks.json` is committed for the same reason.

This is separate from `void-machine self-host sync`, which compiles the **current sources** into an isolated artifact under `.void/machine/generated/` and never wires the repo root (see `docs/ARCHITECTURE.md`, "Source self-host boundary"). Two different questions: self-host asks *do the sources still compile into a working harness*, the install asks *does the shipped harness hold while we work*.

Before this, the floor ran in every consumer project and in none of ours — which is why two NUL bytes reached committed source on 2026-08-06 through a mechanism that was working the whole time, just not connected here.

## Meta-rules

- Any new convention added in a commit MUST be reflected in `docs/*.md` in the same commit
- Record a lasting structural decision with a credible alternative as a short Markdown file with light frontmatter, following `void-decide`. Use a stable unique name and identity, with no shared counter. Preserve historical files, IDs, metadata and links, including `docs/DECISIONS.md`. Ordinary wording, typo and link corrections use normal Git commits; a material change is a new decision linking its predecessor. Doctrine changes still require the human agreement owned by `void-learn`.
- Removed concepts must be removed from the docs at the same time
- Tests run via `pnpm test`; do not skip TDD when adding logic
- Versions are never hand-edited: release-please bumps every manifest in lockstep from Conventional Commits, and `pnpm version:check` fails CI on any drift (see `docs/RELEASING.md`)

## Tool routing inside this repo

| Task | Tool / Pattern |
|---|---|
| Brainstorming the next feature | `void-brainstorm` skill (loads natively in Codex) |
| Writing a plan | `void-plan` skill |
| Reviewing a written plan (pre-execution) | `void-plan-review` skill (lenses CEO/Eng/Design/DevEx, or `all`) |
| Implementing a ticket / feature | `void-implement` skill (one unit, ready→shipped: TDD, UX, security, review, verify) |
| Decomposing work into tickets | `void-ticket` skill |
| Draining independent tickets in parallel | `void-autopilot` skill (one worker per ticket → independent review → local integration → one final PR a person merges) |
| Adding a skill | Author the SKILL.md by hand, run skill-test suite in `test/`; the naming rule applies: `kind: action` takes the bare verb, `kind: standard` the subject it governs |
| Building or auditing a UI | `void-frontend-design` (build) + `void-ui-review` (audit/critique/polish) skills |
| Auditing a live dev surface (API/CLI/SDK/docs) | `void-devex-audit` skill (measured TTHW, error-path tracing, evidence-backed DX scorecard) |
| Live browser QA of a running web app | `void-qa` skill (claude-in-chrome MCP: explore, states, atomic fix loop, report; `--report-only` for no-fix) |
| Periodic engineering retrospective | `void-retrospective` skill (window signals → improvement decisions → learn) |
| Closing a session gracefully — before a clear, an interruption, or the end of a day | `void-checkpoint` skill (route state to its owner, keep the residue, one exact next action) |
| Ship a PR | `void-implement`'s ship pass + configured commit validation + `gh` (release-please owns versions/changelog) |

## On gstack and superpowers (Codex perspective)

- The gstack runtime was removed by DEV-395. QA, design, browser, and shipping use the harness-native paths (`void-qa`, `void-ui-review`/`void-frontend-design`, claude-in-chrome, `void-implement` + `gh`). Historical provenance remains in the coverage matrix and decision log; no shipped path depends on gstack.
- **superpowers** is a Claude Code-specific skill bundle. Codex consumers don't interact with it directly; the harness's adapted equivalents (`void-brainstorm`, `void-plan`, `void-tdd`, `void-debug`, `void-verify`, plus `void-implement`/`void-ticket`) target both runtimes and are preferred over the superpowers originals (see the routing table). Document the adaptation in `docs/plans/skill-audits/`.

## Self-evolution principle

The harness improves from real project usage, never auto-applied.

- **Inbound**: while coding in a consumer project, a perceived "the harness should have X" is filed directly as a GitHub issue here (with source-project context), once it clears the agnostic + harness-worthy bar. The tracker is the triage zone; there is no per-project `proposed/` queue and no `feedback push` step.
- **Requested evaluation**: inspect concrete evidence and propose a bounded change through `void-learn`; no automatic usage audit or absence-of-use inference.
- **HITL is absolute**: no automatic write into doctrine, ever. Every change is a deliberate commit.

## Autonomous mode (opt-in)

`void-autopilot` (core skill) is the single, **in-session** delivery loop. A human launches it; it keeps up to four tickets in flight, one worker each, in its own worktree, where the worker runs `void-implement` whole and stays commit-only. Disjoint footprints run in parallel, colliding ones in sequence (lockfiles and migrations always sequential). The loop never merges remotely (`adr:559cdd1c`): the coordinator lands each ticket on a local integration branch by compare-and-swap fast-forward, through the skill's `scripts/integrate.mjs`, only on a clean verdict from a fresh, read-only independent reviewer bound to the exact change (a verdict carries to a new head only at an identical verbatim patch-id with no ticket file touched by the new base), a green verification of the exact commit, an unchanged shared Git state (`scripts/fingerprint.mjs`) and no protected path. A ticket touching a protected path (the floor in `integrate.mjs`, plus `.void/protected-paths` and `autopilot.protectedPaths` read from the integration tip) goes to a person in its own pull request. The run ends with one pull request into the integration branch, listing each ticket and its reviewed head; the CI, then a person or the merge queue, decide, and the autopilot never merges it. Consent is the explicit config `autopilot` block with `schemaVersion: 3` (see `docs/AUTOPILOT-AUTHORITY.md`), never a run flag. Promotion to the branch that deploys stays human. The `void-machine autopilot` CLI commands that merged remotely are removed; the CLI keeps only the consent reader that `doctor` reports.
