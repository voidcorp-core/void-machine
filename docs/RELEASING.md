# Releasing void-machine

How to ship a new version. One model, one number — everything moves together.

## Model: total lockstep

**One release version governs the retained package and plugin manifests listed below.**
This lockstep policy continues after 1.0; private tooling versions are independent.
Distinguish **versioned** (all manifests, in lockstep) from **published to npm** (only the CLI):

- Plugin manifests (each `plugin.json`; the catalog is self-hosted at `.claude-plugin/marketplace.json`) — versioned.
- Packs (`@voidcorp/pack-monorepo`, `@voidcorp/pack-nextjs`, …) are versioned;
  their skills ship via the marketplace and CLI assets.
- **CLI npm package (`voidmachine`, named in `packages/core/src/data/identity.json`) — the only package
  published to npm.** Self-contained (the kernel is bundled in), so `npx voidmachine` needs nothing
  else from the registry. Releases up to 3.x were published under the former name the identity
  keeps in `formerPackages`.

A skill change, a CLI bugfix, and a runtime helper addition all ship under the same version bump.

### Why one number

- **Coherence.** A skill that references a runtime helper ships in the same version as that helper.
- **Trace.** `void-machine --version` matches `pnpm view voidmachine version` matches the marketplace HEAD.
- **No skew incidents.** Every divergence is a support nightmare. Lockstep eliminates the question.

### When we might split

If runtime npm packages and Claude Code plugins develop genuinely independent cadences (multiple pack runtime patches between marketplace releases), we revisit. Until that's a real observed problem, single number stays.

## Branches: what each one guarantees

Two long-lived branches, with different gates and different levels of autonomy.

| | `develop` | `main` |
|---|---|---|
| Merged by | a person, or an agent they authorized, through the merge queue after a clean local independent review and required CI; the autopilot never merges, and protected paths go to a person | a human, after reading the change as a whole; `void-enforce` refuses an armed auto-merge |
| Guarantees | the suite passed and the doctrine floor held | the above, plus a human said yes |
| CI (`ci.yml`, `void-enforce.yml`) | job set of `main`, plus the `merge_group` trigger | identical job set to `develop`, no merge queue |
| `release.yml` | never fires | fires on every push: release-please, then publish |
| Server-side protection | deterministic required checks, no force-push, no deletion | deterministic required checks and human promotion |

**`develop` uses the same deterministic checks as `main`.** GitHub enforces only
those checks. The review is a rule for whoever merges: no merge without one local
independent review in a fresh read-only context, bound to the exact head, base and
acceptance criteria; missing, stale or blocking evidence means no merge. For the
autopilot's final pull request, that evidence is its list of per-ticket review
receipts, and the autopilot itself never merges (`adr:559cdd1c`). The person who
merges owns that evidence; GitHub does not recertify it through a second model
review, signature bridge or verdict ledger.
External contributions require maintainer review. This trusts the coordinator's
local rights and deliberately gives up the separate review App's credential
boundary. See the [superseding decision](decisions-log/2026-10-23-local-review-reusable-ci--b75aa91f-01a4-403d-924a-78192b2d09e4.md).

The loop never merges changes to its own judging machinery: workflows, local
review code, programme, enforcement hooks and publication controls go to a
person. `void-enforce` refuses an armed auto-merge into `main`, including the
promotion and release PRs. A missing branch protection is never inferred safe.

`promotion.yml` does not recertify historical commits. It checks repository and
event ref, compares trees (so an empty release back-merge does not open a PR),
and creates or updates one same-repository `develop` to `main` pull request.
Duplicate or foreign promotions, unreadable trees and API failures refuse the
operation. Old App checks, external contribution history and merge timelines
are not inputs. The person reviews the complete promotion and required CI.

**`develop` merges through a merge queue.** Required deterministic workflows
answer `merge_group` and use the group's base SHA where they need a diff base.
The local review flow is unchanged; the GitHub model reviewer, App-check
publisher and merge-group relay have been removed together.

### Supervised migration of the live GitHub controls

Versioned changes do not update branch protection. The coordinator must:

1. Pause automatic admission during the transition and inspect required checks
   and App bindings on both `develop` and `main`, including effective rulesets.
2. Have the exact candidate independently reviewed and its deterministic CI
   verified. Retain `validate`, `enforce` and install-conformance requirements,
   strictness, queue policy, admin enforcement, and human `main` promotion.
3. Coordinate the removal of required `independent-review` (App 5070504) with
   workflow retirement. The old `pull_request_target` and `workflow_run` review
   workflows run from default branch `main`; a develop-only merge does not
   retire them. Promote the deletion to main under human control and verify
   both branches before resuming admission. Do not use an admin bypass or leave
   an orphan required check.
4. Check a real PR and merge group for deterministic checks and a promotion for
   create/update/no-diff behavior. `validate` keeps its name and runs the
   current Node runtime. The separate Node compatibility job is removed;
   remove any optional requirement that still names `tests (node 24)` or
   `tests (node 26)` so an orphan check cannot block delivery.

`RELEASE_APP_ID` and `RELEASE_APP_PRIVATE_KEY` still open release/promotion PRs
and are distinct from the retired review App. No credential deletion or rotation
is part of this migration. Existing review secrets/variables may remain unused.

Releasing is unchanged and still happens **only from `main`**: `release.yml` is
triggered by `push: branches: [main]` and nothing about the two-branch flow touches
it. `develop` never publishes anything. Work reaches `main` through a human-merged
PR from `develop`; a hotfix applied directly to `main` must be merged back down, or
`develop` silently diverges and starts testing a tree that no longer matches what
ships.

### The promotion pull request opens itself, and stops there

`promotion.yml` runs on every push to `develop` and keeps a `develop` to `main`
pull request standing whenever `develop` holds something `main` does not. It
opens a draft and never merges it, which is the whole point: merging it is the gate,
and it is the only decision in the cycle that is about content rather than
mechanics. What is automated is the typing, not the judgement.

Its body points to preparation, the human decision and required CI; the complete
PR diff is the change to read. When the promotion is prepared, a person marks it
ready for review. The `ready_for_review` event starts complete required CI even
without another commit. Draft admission remains non-success, so a draft cannot
merge on skipped checks. `main` keeps its existing checks and protections.

An existing promotion receives only a body refresh: a draft stays draft and a
ready PR stays ready as `develop` moves. The workflow never changes readiness or
merges on behalf of a person. Repeated pushes therefore reuse the same PR without
resetting a human choice.

After preparing the promotion, two human merges release it: merge the promotion,
then merge the release pull request that release-please proposes on `main`. The
first says what ships, the second sends it to npm. The back-merge below closes
the loop without asking. See the [CI chain](CI-CHAIN.md) for the complete path and
the audit baseline; deferred job-minutes are not measured billing savings.

### The back-merge is automatic, because the divergence is structural

Merging the release PR writes the version bumps and the changelog to `main`, so
`main` gains commits `develop` does not have on **every** release, and protection
being `strict` refuses the next promotion until they meet. That happened three
times in one day before it was automated.

It is worth being precise about why this is repaired rather than designed away.
Pointing release-please at `develop` would remove the divergence at its source,
and it was the first thing considered. It also proposes a release the moment a
commit lands on `develop`, which is before the human decision that the `main`
gate exists to make. The divergence is therefore a consequence of `main` being
the gate, not a wiring mistake, and automating the repair is the honest trade.

`back-merge.yml` runs on every push to `main` and opens a `main` to `develop`
pull request whenever `main` holds a commit `develop` does not. It decides on
ancestry rather than on content: a promotion leaves a merge commit on `main` that
changes no file, and deciding on content skipped it, which left the next
promotion out of date against a `main` that requires it up to date, with no
merge button (after #381, repaired by hand in #414). Such a pull request carries
no change, and nobody has to read it: it merges on its own.

That pull request merges itself once required deterministic checks pass. The
back-merge workflow constructs it from the human-approved main history and
refuses conflicts instead of resolving them unattended. Its same-repository,
head and base guards remain in the workflow; the removed model reviewer no
longer supplies a special exemption. Native auto-merge still obeys protection
and the queue. It opens a PR instead of pushing into protected develop.

### Promotion cadence: `develop` to `main`

**Promoting publishes nothing.** The `publish` job is gated on `release_created`, which is
only true when the release PR itself is merged. A promotion merely recomputes that PR. So a
promotion costs almost nothing, while a late one costs a diff nobody reads — and the whole
value of the `main` gate is that someone still reads.

That asymmetry sets the rule:

- **Promote when a coherent set of work is green on `develop`.** Coherence is the trigger,
  not the clock. "End of day" can cut a feature in half or bundle three unrelated subjects.
- **Never let a working day pass without promoting.** The clock is the safety net, not the
  trigger. Roughly ten commits is the point where the promotion PR stops being readable.
- **The gate is not "the diff was reviewed".** It is **"the behaviour was validated on
  `develop`"**. Writing down the gate that is actually performed is what keeps it real; a
  gate everyone claims and nobody performs protects nothing.

A `develop` far ahead of `main` is the failure mode this flow is most exposed to. It
reintroduces exactly the unreviewable batch that the sequential autopilot was designed to
eliminate.

## Files that carry a version

The bump script touches **all of these**. Don't edit them by hand.

| File | What it's for |
|---|---|
| `packages/core/src/.claude-plugin/plugin.json` | Core plugin manifest. |
| `packages/packs/<pack>/.claude-plugin/plugin.json` (6 files) | Each pack's plugin manifest. |
| `packages/cli/package.json` | CLI npm package version. |
| `packages/packs/<pack>/package.json` (pack-monorepo, pack-nextjs) | Runtime npm packages with shipped code. |

`packages/cli/dist/core-assets/.claude-plugin/plugin.json` is **generated** at `prepack` time — do not edit.

## The normal flow: exactly two PR merges

Releasing is driven by **release-please** from the Conventional Commits already
enforced here. No one edits a version, dispatches a workflow or approves a job in
Actions on the routine path.

1. `promotion.yml` maintains one `develop -> main` PR, creating a draft when
   none exists and preserving an existing PR's readiness. When the promotion is
   prepared, a person marks it ready for review to start complete required CI.
   **Release action 1:** merge that promotion PR by hand after its required checks
   pass and the complete change is accepted. There is no retrospective review
   certification of the commits already integrated into `develop`.
2. On `main`, release-please maintains one version/changelog PR. It changes every
   versioned manifest in lockstep and is opened with the bounded Release App, so
   normal branch-protection checks run. `feat:` gives a minor bump, `fix:` a patch,
   and a breaking change a minor bump before 1.0.
3. **Release action 2:** merge the release-please PR after reading the version and
   changelog and after all required checks pass. This merge creates `vX.Y.Z` and the GitHub Release. It is the npm
   publication authorization.
4. `validate-release`, with `contents: read` and no OIDC, resolves the immutable
   tag, proves its commit is on protected `main`, checks original delivery freshness,
   and packs the CLI once. Preparation and safety/size readers come from the
   current `release-control` checkout and explicitly target `RELEASE_TREE`, even
   when recovering an older tag. The target tree supplies its freshness checks,
   package lifecycle and type/tests; its historical archive producer/readers are
   not invoked. Current control binds the fresh archive to the historical
   source/version and the current run before any readers inspect those bytes. The verified `consumer.tgz` is renamed to `voidmachine-X.Y.Z.tgz`
   without repacking. It uploads that tarball plus an integrity
   manifest containing the release identity, SHA-256 and npm SHA-512 integrity.
5. `publish` is the only job with `id-token: write`. It checks the artifact's exact
   GitHub ID, service digest, workflow run and head SHA before download, then
   recomputes every manifest and tarball check. It performs no checkout, install,
   build, test, pack or package lifecycle step. If the version is absent it runs
   `npm publish "$TARBALL_PATH" --access public --ignore-scripts`; if the exact
   version already exists it never attempts an overwrite. Its tested classifier
   distinguishes structured npm errors on stderr, transient failures, missing
   attestations and conflicting bytes, and it requires npm 11.5.1 or newer.
6. `verify-publication`, with no OIDC, environment or package credential, installs
   the exact public version with scripts disabled, runs
   `npm audit signatures --json --include-attestations`, and verifies the npm
   bundle with `gh attestation verify --digest-alg sha512`. The signed subject,
   repository, workflow, `main` ref, workflow head commit, run and attempt must
   all match. A new publish must name the current execution; an existing-version
   retry derives and verifies the original canonical producer from the signed
   bundle instead of pretending the retry signed historical bytes. The separately
   verified artifact manifest binds those bytes to the release commit selected by
   the immutable tag. Registry metadata alone is not success.
7. `back-merge.yml` returns the approved release output to `develop` through
   native auto-merge after the same required checks pass, the one pull request
   the review verdict exempts.

There is no normal-path workflow dispatch, deployment approval, npm token or
manual laptop publish. A green publish without a green `verify-publication` is an
incomplete release, not success.

### Exceptional retry after a failed publication

Recovery is deliberately visible in Actions because it is exceptional. Dispatch
`release.yml` **from `main`** with the required input `release_tag` set to the
existing closed form `vX.Y.Z`. The matching GitHub Release must already exist, its
tag commit must still be reachable from protected `main`, and all versioned
manifests must match `X.Y.Z`.

The retry rebuilds and validates that immutable tree, then follows the same
artifact, registry and provenance gates. It never means "publish whatever main
contains now", never moves a tag, never repairs an old release tree, and never
overwrites a registry version. If npm already contains the exact bytes, the retry
is idempotent only after the same cryptographic verifier passes. Otherwise fix the
cause on `develop` and cut a new version.

### First publish of a package name (one-time bootstrap)

npm Trusted Publishing configures a publisher on an **existing** package only: `npm trust`
states that "the package you're configuring must already exist on the npm registry"
(https://docs.npmjs.com/cli/v11/commands/npm-trust), and the web settings live on the package page.
A new name therefore needs one publication before CI can publish it, and that publication
must not be the release itself: `release.yml` classifies an already-present version as
`existing` and then requires npm provenance on its bytes, which a hand publish never carries.

The name is reserved with a placeholder, then the release goes through CI like any other:

1. From a scratch directory, publish a placeholder `voidmachine@0.0.0` interactively, as a
   maintainer with account-level 2FA: a `package.json` with the name, version `0.0.0` and the
   `repository.url` of this repository, a README saying the package is reserved. Enter the OTP
   when prompted; no token is created or stored.
2. Configure the trusted publisher on it, on npmjs.com (package **Settings → Trusted Publisher →
   GitHub Actions**) or with npm 11.15 or newer:
   `npm trust github voidmachine --file release.yml --repo voidcorp-core/void-machine --env npm-publish`.
   The environment is not optional here: leaving it blank is what made any branch publishable.
3. Merge the release pull request. `publish` finds the version absent, publishes it tokenlessly
   with provenance, and `verify-publication` proves it. `latest` moves off the placeholder.
4. Only then deprecate the former package towards the new one
   (`npm deprecate <former>@"*" "renamed to voidmachine"`), so nobody is pointed at a name
   that has nothing to install yet.

An `E404` on publish is a credential problem, and the credential to suspect first is the one the
workflow injected, not the one npm is missing: `setup-node`'s `registry-url` input once wrote an
`_authToken` line into a temporary `.npmrc`, so npm believed it already had a credential and never
ran the OIDC exchange (actions/setup-node#1551).

## External controls that make the workflow claims true

npm matches organization, repository, workflow filename and optional environment;
it does not match a branch. The workflow is therefore only one layer. Before a
production release, an operator with temporary administrative authority reads
these controls, changes only a mismatching value, then reads it back:

- `main` allows pushes only by `folpe`; the Release App, teams and other users are
  absent. `main` and `develop` keep strict `validate`, `enforce`, and the Ubuntu,
  macOS and Windows install-conformance checks, with admin enforcement and no
  force-push or deletion.
- Repository Actions are enabled with `allowed_actions: selected` and
  `sha_pinning_required: true`. GitHub-owned actions are allowed; the only public
  patterns are `pnpm/action-setup@*` and
  `googleapis/release-please-action@*`. Every effective workflow reference is a
  full commit SHA.
- The Release App installation is selected-repository mode for exactly
  `voidcorp-core/void-machine`. Its ceiling is repository `Contents: write` and
  `Pull requests: write`, plus implicit metadata read. It has no Actions,
  Administration, Environments, Secrets or organization permission.
- One active `v*` ruleset lets only that App create a tag. A second active `v*`
  ruleset blocks tag update and deletion with no bypass. Immutable releases are
  enabled for this repository.
- `npm-publish` accepts only `main`, has no required reviewer and cannot be
  admin-bypassed. Its absence of reviewers is intentional: the release PR merge
  is the second human authorization, so an Actions approval would be a hidden
  third action.
- npm Trusted Publisher is exactly organization `voidcorp-core`, repository
  `void-machine`, workflow `release.yml`, environment `npm-publish`, publish-only.
  Maintainer accounts and the organization use secure 2FA, and no legacy or
  granular token retains publish authority.

Safe read-only audit examples, none of which print a token or App key:

```bash
gh api repos/voidcorp-core/void-machine/branches/main/protection
gh api repos/voidcorp-core/void-machine/actions/permissions
gh api repos/voidcorp-core/void-machine/actions/permissions/selected-actions
gh api --paginate repos/voidcorp-core/void-machine/rulesets
gh api repos/voidcorp-core/void-machine/environments/npm-publish
gh api repos/voidcorp-core/void-machine/immutable-releases
npm trust list voidmachine --json
```

The npm command requires an authenticated npm 11.15 or newer maintainer session;
it never runs in the publishing workflow. Installation-repository pagination and
organization 2FA inspection likewise need owner/admin authority. These checks are
operator-run because storing a standing administrator credential beside a publish
workflow would create a more powerful release path than the one being audited.

### Fail-closed diagnostics

| Diagnostic | Likely cause | Safe correction |
|---|---|---|
| `release tag must match vX.Y.Z` or no matching GitHub Release | The recovery input is malformed, missing, or points at something that was never released. | Dispatch from `main` with the existing immutable tag. Do not substitute a SHA or move/create a tag by hand. |
| `artifact-id`, service digest, workflow run/head, manifest, or tarball digest mismatch | The cross-job artifact is stale, substituted, corrupt, or belongs to another run. | Stop. Preserve the run evidence, discard the artifact, and rerun from the same immutable tag only after identifying the mismatch. |
| `Published version has different bytes` | npm already owns `X.Y.Z` with integrity different from the validated tarball. | Treat as a release integrity incident. Investigate and cut a new version; npm versions are never overwritten. |
| npm signature, Sigstore certificate, workflow/ref/workflow-head/run/attempt, or signed subject mismatch | Public bytes are unattributed, the wrong workflow produced them, or evidence conflicts with this execution. | Treat the published version as unverified. Preserve npm/GitHub evidence, investigate credentials and workflow history, then fix forward with a new version. |

Transient registry errors and delayed attestations are retried only within the
documented bounds. Exhaustion stays red; it is never converted into a successful
publish merely because the version is visible.

`pnpm version:check` keeps the 18 retained release manifests at the canonical core
plugin version. Development CI and local changed-file selection skip this check
only for explanatory documentation, known test-only edits and the pure engine
policies already recognized by impact selection. Manifest, release configuration,
generation and uncertain changes keep it; promotion to `main` and the tagged
publication candidate always run it. Hook and core-asset freshness checks remain.

DEV-1409 retains the publication and back-merge controls unchanged. Native npm and
GitHub signature verification alone does not establish the expected current run
and attempt versus an existing publication's producer, or bind those identities
to this release archive. No equivalent replacement for the complete existing
contract was demonstrated, so no provenance-check reduction is claimed. The
30-minute job ceiling and 12-minute pause allowance remain; no release timing was
remeasured and no publication or back-merge was triggered to test this change.

Release PRs receive the same five checks as feature PRs, and getting there took
three releases to get right — so the reason is worth keeping.

A pull request opened with `GITHUB_TOKEN` triggers **no workflows**. That is a
deliberate GitHub anti-recursion rule, not a repository setting, and no amount of
permission granting changes it. ("Allow GitHub Actions to create and approve pull
requests" is enabled here and was never the blocker.)

The workflow used to answer that by hand: resolve the single open
`autorelease: pending` PR, dispatch `ci.yml` and `void-enforce.yml` at its exact
head, then approve the `pull_request` runs sitting at `action_required` — because
branch protection reads the checks attached to the PR, and on 2.3.0 both
dispatched runs were green while the PR stayed `BLOCKED`. It also had to scope
the approval to the head SHA rather than the branch (2.4.0: a long-lived release
branch met the quota with never-approved runs from previous cycles) and to poll
rather than sample (2.3.1: `prs_created` turns true before the PR is searchable).

All of it is gone. The release job now mints a token from a **GitHub App**
(`RELEASE_APP_ID` + `RELEASE_APP_PRIVATE_KEY`, `Contents` and `Pull requests` as
read & write, installed on this repository only) and hands it to release-please.
An App token is not `GITHUB_TOKEN`, so the pull request it opens triggers
workflows normally. The `actions: write` permission went with the dispatch.

`packages/cli/src/lib/release-workflow.test.ts` pins this: the App token is used,
and none of the removed machinery has crept back. A single `GITHUB_TOKEN`
fallback would restore the whole failure silently and would only be noticed at
the next release.

`validate-release` reruns the full release safety suite against the tagged tree.
The OIDC-capable `publish` job deliberately cannot run that repository code; its
defense in depth is artifact service identity plus independent byte verification.

The CI validation lane also runs `self-host sync` followed
by `self-host doctor`. Sync builds the hook runner directly from current
TypeScript with the source checkout's esbuild, compiles and executes a
current-source runtime-adapter worker under the isolated staging boundary,
revalidates the source hash before publication, verifies the deterministic
receipt, executes both hooks, and replays their canonical events. No generated
self-host file is published or committed. Doctor never builds, and missing, stale or
drifted artifacts fail independently of legacy receipt rollout modes. Missing Claude/Codex executables are
reported as degraded rather than certified. When present, a bounded `--version`
process smoke receives no ambient credentials. Installation steps emit bounded,
structured start/finish events with their runtime, operation and duration, so an
outer timeout retains the last active step. Consumer suites stop at the first
failed proof; later suites are not launched after that failure. These diagnostics
do not change the 120-second execution limit or authorize a retry.
The consumer invocation performs one offline npm installation of the verified
tarball in a temporary package directory. The real
`npm exec --offline --yes -- file:<tarball> --version` still proves manifest-based
bin selection against that package directory and cache, and requires the exact
version recorded in the verified artifact manifest. npm may materialize its
internal execution tree. Install, hooks and autopilot suites share the immutable
CLI on that OS; every writable runtime project keeps its own environment,
receipts and user files. Real init/update and installed-hook assertions remain.
Hook conformance removes each runtime's wiring and an owned skill, requires doctor
failure, repairs through `runtime add`, and proves healthy doctor and hook allow/refusal
behavior. The `both` fixture repairs Claude then Codex separately, preserving user
settings, private skills, project doctrine and the other runtime's hook manifest.
Package installation is measured separately; runtime p50 covers init/update only.
No package directory survives the invocation or crosses OS boundaries, and the
existing suite deadlines remain unchanged.
Install conformance and later
runtime-invocation certification remain separate gates.

There is no manual release fallback. Release Please owns version and changelog
updates, including a deliberate version through its native `Release-As` footer.
The protected release workflow owns npm publication. A release failure is recovered
with the immutable tag retry above or with a new fix and version.

Consumers on a project pull the new version with:

```bash
void-machine update    # refresh marketplace cache + bump .void/config.json pins
# then restart Claude Code
```

## Package size ceilings

`pnpm check:size` reads the same CLI archive as safety and conformance in CI and
release. Only the CLI is published by the supported release workflow; internal
packs are still built and tested, but are not separately packed or size-budgeted.
Standalone inspection prepares its own lifecycle-complete archive after checking
original delivery freshness.

The compressed-byte ceiling in `PACKAGE_LIMITS` is 1,100,000 bytes. DEV-1143
measured the post-retirement CLI at 914,621 bytes, leaving about 20% headroom
while catching accidental doubling. This measures downloaded bytes, not startup
context or execution time. A breach requires inspecting payload growth; a
necessary ceiling revision requires a measured archive and a documented reason.

## What counts as breaking

The existing SemVer policy applies to the shared release version:

- **Major**: removes/renames a skill, hook, agent, or manifest field consumers reference. Changes the location of doctrine files. Changes a runtime npm package's public API in a breaking way.
- **Minor**: new skill, new hook, new pack, new runtime export. Additive change to PHILOSOPHY.md.
- **Patch**: skill content edits, hook bugfixes, CLI bugfixes, internal refactors with no consumer-visible API change.

When in doubt, prefer minor over patch — consumers are alerted either way.

## Why release-please, not changesets

We chose **release-please**: it derives the bump from Conventional Commits (which
we already enforce), so there is no per-PR ceremony, and its `extra-files` config
updates the retained package and plugin manifests in lockstep from one canonical
version. The release PR keeps a human gate.

[changesets](https://github.com/changesets/changesets) was used earlier for CLI
npm versioning and removed in v0.5.4: its model (independent versions per package,
per-package CHANGELOGs) contradicts the single-number lockstep. If runtime npm
cadence ever splits from marketplace cadence, revisit.

## CHANGELOG

`CHANGELOG.md` is generated and maintained by release-please from the Conventional
Commit history (grouped Features / Bug Fixes). Do not hand-edit it.

## Enforcement at promotion

The separate `void-enforce` workflow judges the complete committed diff against
its target branch. Installation-manifest ownership restricts tool writes to
exclusively managed assets; the six exact co-owned project paths skip only that
ownership refusal. Local writes retain lexical protected-path and content checks.
Checked-out CI evidence retains protected secret/key/credential/Git paths and
content scans without the pre-write ownership restriction. CI does not certify
installer provenance or human approval of doctrine changes. See the
[co-owned protection decision](decisions-log/2026-10-11-co-owned-tool-write-protection--6d3bbad2-35d7-4bfe-884a-70e95cff0239.md).

The bounded source reader still requires complete source within 64 KiB. When a
command exceeds it, extract a cohesive module and preserve behavior with tests;
do not raise the ceiling or exempt the command to make promotion green.

## Development feedback and integration admission

Keep implementation PRs in draft while iterating with focused local tests and types.
`ci` skips its expensive draft jobs; the required `validate` job and `void-enforce`
stop before package installation with `CI_DEFERRED_DRAFT`. This is expected preparation,
not evidence that tests failed or passed. A skipped required job reports success in
GitHub, so the admission guard must stay inside the required jobs. The
`ready_for_review` event starts real validation even when the commit is unchanged.
`converted_to_draft` cancels stale PR work; only PR runs share cancellation groups.

Ready PRs and every merge group retain the complete job set and exact subject checks.
`ci` no longer repeats that suite on push to `develop`: `promotion.yml` independently
consumes that push; required deterministic checks still answer merge groups;
release runs remain on `main`. Push to `main` and manual CI still run. No remote branch
protection is changed. Work on merge-control paths still requires human integration.

Consumers receive the same executable guard and workflow template beside installed
`void-implement` skills. See [the adoption procedure](../packages/core/src/skills/void-implement/references/ci-feedback.md).
Adoption is explicit and preserves each project's real validation commands, review
and enforcement. The reusable enforcement caller declares ready/draft transitions
and merge-group events, and alone owns PR cancellation; the callee uses an immutable
admission guard inside its bounded required job. Preserve existing check names.
The optional [Bun audit](DEPENDENCY-AUDIT.md) remains independent of quality;
its schedule refreshes advisories without replacing required candidate evidence. Rollback restores prior workflow triggers and removes admission
steps together; it restores draft CI cost without altering mission history or budgets.

Draft creation is permitted throughout development. Reuse the branch's existing PR
when handing off the final candidate and mark that same PR ready; create a PR only
when none exists. In Autopilot, workers remain commit-only: the coordinator owns
pushes, PR changes and tracker transitions. Drafts remain ineligible for review
and merge admission. No hook prohibiting draft creation exists to disable.

`update` replaces harness-owned skill files from the new package in both runtimes,
including older handoff wording. It preserves private project doctrine and adjacent
user skills; changed files whose ownership cannot be proved remain conflicts rather
than being silently overwritten. No consumer update is implied by a source change.

## Shared primary Node

`.node-version` owns the exact primary Node version for local development, CI
and release. The isolated publication job receives setup-node's resolved version
from `validate-release`, so it needs no source checkout or duplicate version.
Recovery builds use the current trusted release-control version file even when
an older release tag predates it. Every first-party package declares Node
`>=26.12.1`; the older-runtime compatibility lane is removed. Raising this floor
is a breaking consumer change and carries a `BREAKING CHANGE` footer for
release-please. Node 24 type declarations and bundle emit targets remain
conservative compile-time baselines; they do not declare runtime support or
select a CI runtime. Reusable consumer
enforcement reads `.void-enforce-runtime/.node-version` from its immutable harness
checkout, never a required file in the caller repository.
