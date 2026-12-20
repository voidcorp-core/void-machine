---
name: void-implement
description: Use when taking a single ticket from ready through shipped at expert-team quality. Triggers on starting a ticket, taking an issue, or picking up a backlog item to execute.
---

# implement

One ticket, taken from ready to shipped, with the coverage a senior expert team would give it: architecture, tests, end-to-end, UX, security, review. This is the single canonical definition of "execute one ticket well." Both interactive work and `void-autopilot` delegate here, so the cycle is defined once and improving it improves both.

**Core principle:** keep the senior engineering floor, scale the work to the actual change.
This skill owns applicability across the cycle: inspect the affected behavior, boundary and risk
once; load relevant standards and seek targeted expertise for consequential unresolved choices,
missing expertise or concrete high-impact risk.
An explicit user request with clear scope and acceptance criteria is an executable unit; a
tracker ticket, separate spec or plan is not required merely to begin authorized work.
Stop when acceptance criteria, applicable proofs and independent review are satisfied.
Preferences and optional improvements never start another correction cycle. TDD before new
behavior, security, KISS and SOLID remain requirements; ceremony is not a substitute for them.

**Attribution**: see `.source`.

---

## Delegation and the review cycle

The coordinator keeps the user's intent, the decisions and the synthesis.

- **Who writes.** Work directly on a tiny or tightly coupled change. Delegate substantial
  implementation to one writer in a fresh context, through the runtime's native agents. That
  writer keeps the unit through every correction and never delegates the whole cycle again.
  Without native agents, work in sequence and say so: a required independent review or
  isolation stays a blocker, never replaced by self-review.
- **The brief.** Give pointers, not copies: the objective, the ticket, the files the delegate
  owns, its permissions, the acceptance and the result format. Tell a writer it is not alone and
  must preserve others' changes. Concurrent writers need their own worktree and disjoint files;
  otherwise serialize. Count every child against the runtime's
  available slots.
- **Collecting.** A wait timeout is not a failure, and a finished turn is not an accepted result.
  Reconcile an uncertain launch before retrying, and retry at most once, for a confirmed
  transient failure. Send corrections to the same agent. An explicit model choice by the user
  wins; never downgrade a reviewer or a security judgment to save cost.

The review cycle, bounded:

1. The writer implements, verifies and commits the candidate.
2. One independent general review, in a fresh read-only context distinct from the writer, on the
   exact commit: `reviewedCommit`, `baseCommit` and the acceptance criteria hash. Give the reviewer
   the `base...head` diff with both SHAs as data, inline when short, otherwise in a file outside
   the worktree; without it the reviewer returns `degraded`. Keep its actual result. Never invent
   a review, an identity or an independence.
3. Only a concrete blocking defect requests correction: the violated criterion, the consequence,
   the evidence and the resolution condition. An advisory finding never blocks, never consumes a
   correction and never triggers another review.
4. Corrections go as one batch, verified against the original findings and the affected behavior
   only. A new blocker must show a regression from the correction or a defect in the original
   scope. Carry an unresolved blocker until an evidenced resolution; silence is not resolution.
   The writer may answer a finding with a reasoned disagreement and its evidence instead of a fix;
   one independent opinion may settle that point without reopening the general review.
5. At most two correction batches after the initial review; under `void-autopilot`, two review
   rounds in total. An agent restart, an incomplete review, a transport repair or a resume
   consumes no batch and resets nothing. At the limit, stop, and expose the cause, the owner and the next action. Never
   declare completion with an unresolved blocking defect.

---

## When to invoke

- Starting any single ticket or issue you intend to implement and ship.
- Once per ticket by `void-autopilot` (the per-ticket cycle IS this skill, run inside a worktree subagent).
- After `void-ticket` produced the ticket: its declared passes are an accelerator HINT. You ALWAYS evaluate the predicates yourself; a declaration may only ADD a pass, never cancel one whose predicate fired.

Do NOT use this to plan several tickets (that is `void-plan`) or to author the ticket itself (`void-ticket`).

---

## The cycle

Run in order. Each pass names the skill it composes and the predicate that fires it. `ALWAYS` passes never skip; conditional passes skip only when their predicate is false. You ALWAYS evaluate every predicate yourself against the actual change: a ticket declaration may ADD a pass, never cancel one whose predicate fired.

1. **Ingest + completeness gate** (ALWAYS). Read the complete explicit request or ticket, available acceptance criteria, affected contracts and real blockers. Reuse decisions already authorized in the conversation. Resolve only ambiguities that change the result, safety or scope; missing labels or a prose template do not block implementation. Use `void-brainstorm` for an unresolved structural choice and `void-plan` for dependent steps that need durable coordination, not for routine edits. For provider-backed work, read native relations and claim before edits; an immediate delegated start reuses the coordinator’s complete current contract and observed claim. Refresh missing, truncated, uncertain, delayed or resumed inputs and relevant relations. Standalone execution owns this intake. The authorized native milestone supplies its approved plan/spec links.
2. **Architecture pass** (IF structure, a module boundary, data model or public contract changes). Apply `void-hexagonal-architecture` and `void-domain-driven-design` to the affected boundary. Keep KISS and SOLID: a layer or branded type earns its place through an invariant, responsibility or substitution contract, not its name. Consult `solution-architect` or `doctrine-critic` when a concrete design question needs that expertise. Honor applicable ADRs; use `void-decide` only for a lasting structural choice.
3. **Source grounding** (ALWAYS; the source depends on what the change touches). Read the relevant sources before the first line. For a third-party configuration, schema or call signature, compose `void-source-driven-development`: official documentation **of the installed version**, never an upgrade by default. For internal code, read the owning contract, types, source and project docs of what you are about to change. Assumed semantics produce bugs that cost hours to find, and the assumption is invisible in the diff — which is why this runs before the writing rather than at review. Cite a source briefly when it helps understand or record a choice; a missing citation never blocks on its own.
4. **Migration safety** (IF it changes a DB schema or ships a migration). Compose `void-migrations`, including its installed Drizzle/migrator guidance when applicable: zero-downtime, two-phase, batched backfill, locking analysis. **Once the migration is generated and safety-reviewed, apply it to the dev/local database before the TDD and E2E passes run** — otherwise those tests execute against a stale schema and prove nothing about the new shape. **This cycle only ever applies to dev/local; production migrations run through CI / GitHub Actions on merge, never from a worker or this session** (see the `void-migrations` anti-rule). A schema change must never reach the rest of the cycle without this pass.
5. **Targeted preparation advice** (IF consequential uncertainty, missing expertise or concrete high-impact risk warrants it). Invoke the relevant domain specialist early, as a native agent; reuse its advice through corrections unless its actual inputs change. Add an expert only for a distinct risk the primary cannot cover. Give the accepted brief, affected contract and bounded question; collect its actual response before code. Documentation-only, generated-only or mechanical changes with no behavioral/contract effect need no coding specialist. This advice is not an automatic canonical gate or a quorum of every applicable profile. Reconcile uncertain invocations, keep at most four simultaneous agents, and never treat a wait timeout as failure. Preserve real unresolved findings and author-owned evidence obligations; advice never substitutes for final independent review.
6. **TDD implementation** (ALWAYS). During development, the coordinator may create or reuse a draft pull request for the branch. Keep work-in-progress PRs in draft and run focused local checks; do not wait for full remote CI per iteration. `void-verify` owns the transition to complete integration checks and its portable CI template. The single lead writer composes `void-tdd` + `void-testing`. Red, green, refactor. Unit tests for the behavior, green before moving on. Review specialists remain read-only.
7. **Async + idempotency** (IF it sends email, calls an external side-effecting API, enqueues a job, or mints a single-use token). Compose `void-async-safety`: idempotency keys, replay/dedup window, bounded retries, single-use enforcement.
8. **End-to-end tests** (IF changed user behavior crosses integration boundaries that focused tests cannot prove). Extend the relevant journey in the configured E2E suite. Reuse an existing current proof that already covers the changed contract; do not add a duplicate journey for a local presentation edit.
9. **UX/UI pass** (IF a UI contract changes). Apply `void-frontend-design` and `void-accessibility` to affected controls, states and viewports. Verify keyboard/touch parity and mobile/desktop behavior for the changed surface through focused tests and `void-qa`. Use `void-ui-review` for a new or materially redesigned journey, or a specific unresolved usability defect; a local edit does not trigger a full application audit. Existing design standards remain binding.
10. **Security pass** (ALWAYS inspect the change; focused analysis IF a trust boundary changes). Apply `void-security` to external input, auth, tenancy, untrusted content, secrets and side effects as they are designed and implemented. A final security review does not replace safe boundaries during development. Its full-audit mode requires an explicit request; routine boundary analysis does not start another complete review.
11. **Review** (ALWAYS). Run the single independent general review in the bounded cycle above. Compose `void-code-review` for that pass. Preparation specialists address the uncertainty or risk that warrants their expertise; they are not a mandatory panel. After corrections, inspect only the affected findings and behavior. Findings are judged by demonstrated consequence, not reviewer majority.
   **Judge the change by economy of means**: subtract before adding (remove or fuse an existing rule, file, layer or proof first, never invent a removal to show one); the simplest design that holds; one owner per rule, with shared code justified by a shared reason to change, never by resemblance; minimum useful layers, each with its own responsibility and boundary. A judgment, not a score, explained briefly only when that helps record a choice. It blocks only on a demonstrated defect (security, broken behavior, or a boundary or contract violated with a real consequence); anything else is advisory.
   **Review the draft against the anti-patch rule.** The review is real; no verbal ritual is required. The first implementation that comes to mind is often a patch at the wrong level of abstraction: tokenising a string where the API takes a typed schema, mocking a field the real adapter never returns, disabling a flag instead of understanding what it blocks. A V0 mock mirrors the real adapter's signature, never a convenience one. It is judged **here**, on the first draft, because before the writing there is nothing to judge — and it does not belong to the Architecture pass, since a patch slips in precisely through the changes that touch no structure at all.
12. **Verification before completion** (ALWAYS). Compose `void-verify` for applicable typecheck, tests, hooks and affected viewports, all observed not assumed. Reuse proofs whose declared inputs are unchanged; re-run affected proofs, plus required integration checks on the candidate. **A red suite is adjudicated before proceeding** (from gstack `/ship`): each failure is *in-branch* (you touched the test/code, or it traces to the diff → it is yours, fix it) or *pre-existing* (neither touched → offer fix / TODO / skip); ambiguous defaults to in-branch. Test on the **merged base**, not the stale branch. Completion requires the independent review, resolution of blocking defects, and fresh applicable verification proofs; native runtime attestation alone is not a delivery prerequisite.
13. **Dogfood the shipped surface** (IF the ticket adds or changes a CLI command, a hook, an executable skill, or any output a person will read). Run the thing, on the **real repository**, and quote what came back in the evidence.
    This exists because the passes above have a measured hit rate of zero on a whole class of defect. Six shipped on 2026-08-06 with typecheck, lint, 2,700 tests and five CI checks green: five were caught by using the thing on the real tree, one by the harness itself, none by CI and none by the human merge gate. One of them reported "5 path(s) not extracted" about files it had read, parsed and indexed — the exact lie the feature existed to prevent — and it surfaced by running the command on the repo, after merge. Under autopilot nobody comes back to the previous ticket, so a defect found that way is a defect not found at all.
    **A fixture is not a dogfood.** The fixture is the shortcut that would have missed every one of the six: the two oversized generated artifacts that exposed the false count existed only in the real tree. **And "the command did not crash" is not an observation** — the output has to be read, and quoted rather than summarised as "works". A surface that genuinely cannot run here (a deploy, a remote service) has its limitation named, never worked around in silence. Keep the run read-only or reversible.
14. **Dispose of what you found** (ALWAYS). A cycle surfaces defects that are not this ticket: an incoherent skill, a stale doc, a contract that lies. Do not file them on their merits. Compare each against the unit you are building, judged against the approved objective: it either blocks this unit and is fixed here, or it beats this unit and becomes the next one, or it is **dropped**. Report only findings that affect delivery, a human decision or unreconstructable evidence; do not produce a dropped-findings ledger. Record only evidence that cannot be reconstructed — a failure seen once, a measurement — with the command that replays it. The admission rules are `void-ticket`'s; this pass is where they fire.
15. **Ship** (ALWAYS). Reuse the existing PR for the branch (create one only if absent), attach verification evidence, and mark the same pull request ready when the candidate meets the review handoff requirements. Then move a tracker-backed ticket to **In Review**. Move it to **Done** only after merge and final verification of the merged state. Commits are **bisectable** — one logical change each, dependency-ordered (infra → domain + tests → edge/UI + tests), each independently valid and reversible. Explain the reason for substantive changes, mark breaking changes and include relevant references. A regression test and its fix may share one commit; `void-tdd` and `void-debug` own observed RED/GREEN evidence, not phase commits. Use the project’s configured commit validation for syntax. Preserve accurate AI attribution using the exact trailer supplied by the runtime or applicable instructions; never invent an identity. Under `void-autopilot` the worker is commit-only: no push, no pull request, no tracker move past In Progress. Its last commit carries the trailer `Void-Ticket: <id>`, and before returning it merges the current integration tip into its branch and re-runs its checks. The coordinator verifies, has the loop's reviewer perform the independent review of step 11 on the exact head, and lands it locally; the final pull request belongs to the coordinator and its merge to a person.

---

## Tracker lifecycle

For every tracker-backed ticket, the tracker is part of execution, not an after-the-fact mirror:

- **Claim before edits**: read status and relations, verify blockers and holds, then set `In Progress` and assign the current maintainer. Reuse a complete current coordinator handoff and observed claim for immediate delegated work; refresh relevant state on delay, resume or uncertainty.
- **Keep it truthful**: maintain native blockers and add a concise comment when a material blocker, scope decision, or external dependency changes the contract.
- **Leave a bounded handoff**: keep status, assignee, dependencies and PR links accurate. Use the explicit local checkpoint for a routine pause in the same workspace. Comment for a material blocker, decision, changed scope, useful result, explicit request or handoff to a person/machine without that checkpoint. Under Autopilot the coordinator owns shared updates.
- **Review before done**: after ticket gates pass, attach PR/evidence and use `In Review`; use `Done` only after merge and final verification.
- **Respect human gates**: collect evidence and request approval, but never complete a gate or merge without the declared human action.
- **Fail closed**: when authorized scope requires provider-backed execution and the declared adapter cannot perform a required read or write, stop that action. Do not select another unit or maintain a competing local current/next-unit pointer.

Never place secrets, full prompts, full model responses, or private source in tracker comments.

---

## Primary domain advice

When advice is warranted, select the smallest useful expertise from the unresolved contract or risk, not every touched filename. Routine changes do not require consultation.

| Main change | Primary specialist |
| --- | --- |
| UI interaction / rendering | `frontend-engineer`; `experience-designer` for unresolved journey design |
| Business invariants / domain model | `solution-architect` |
| Public API / integration contract | `api-integration-engineer` |
| Data / API / shared-config migration | `data-migration-engineer` |
| Security / auth / tenancy | `security-engineer` |
| Runtime reliability / async operations | `observability-sre-engineer` |
| Measured performance bottleneck | `performance-engineer` |
| CLI / SDK / developer workflow | `devex-docs-engineer` |
| Cross-module structure | `solution-architect` |

If several domains change, the primary covers the dominant contract and requests only missing
expertise for a distinct risk. Record the selection and actual result in existing task evidence.
If the required capability is unavailable, state that limit and its delivery consequence; never
invent consultation or start another preparation loop. Runtime-native advice is sufficient.

## Triage: what "fast" means

Evaluate every predicate against the actual change. Never let an upstream declaration suppress a pass whose predicate is true.

| Pass | Fires when | Skippable |
|------|-----------|-----------|
| Ingest + completeness | always | no |
| Architecture | structure / boundary / data model / public type | yes |
| Source grounding | always (official docs if third-party, project contracts if internal) | no (source varies) |
| Migration safety | DB schema change or migration | yes |
| Domain advice | consequential uncertainty, missing expertise or concrete high-impact risk | yes |
| TDD implementation | new or changed behavior; preserve existing proof for mechanical work | no when applicable |
| Async + idempotency | email / external side effect / job / single-use token | yes |
| End-to-end tests | changed journey needs integration proof | yes |
| UX/UI | affected UI contract; full audit only for a material journey change | yes |
| Security | inspect every change; focused analysis of changed trust boundaries | no (scope varies) |
| Review | always | no |
| Verification | always | no |
| Dogfood | CLI command / hook / executable skill / output a person reads | yes |
| Ship | always | no |

"Fast" = skip the passes whose predicate is false. It never means skipping an `ALWAYS` pass, or one whose predicate fired, to save time.

---

## Red flags: STOP, you are skipping a triggered pass

| Rationalization | Reality |
|-----------------|---------|
| "One-line change, skip the review" | Review is ALWAYS. One-liners ship the worst regressions. |
| "No UI here, skip security" | Security quick-scan is ALWAYS; a backend input is a bigger injection surface than a button. |
| "Tests after, ship now, it works" | TDD is ALWAYS. Tests written after green prove nothing about intent. |
| "It hits a trust boundary but it is internal" | Internal trust boundaries still need focused security analysis. Tenancy leaks are internal. |
| "Going fast means skipping E2E" | Fast skips passes whose PREDICATE is false, not the ones that fired. |
| "The ticket looked complete, skip the gate" | The gate is one read. A missing edge case found now is hours saved later. |
| "It works, I'll clean it up after" / "I'll mock that field to unblock the test" | That IS the patch, and it sits at the wrong level. The test going green is not the evidence — refactor the approach, do not paper over it. |
| "I know how this library works, no need to open the docs" | Assumed semantics are the expensive bug: invisible in the diff, found hours later. Source grounding reads the docs of the INSTALLED version, which is not the one memory holds. |
| "The tests are green, no need to run it" | Green tests and a working surface are different claims. Six defects shipped past 2,700 of them; what caught five was running the thing. The Dogfood pass fires on a surface, not on a doubt. |
| "I dogfooded it on the fixture" | The fixture is the shortcut. It holds what you thought to put there, which is never the artifact that breaks the count. Real repository or it did not happen. |
| "It renders, ship the UI" | Rendering is not craft. The UX/UI pass runs `void-frontend-design` + `void-ui-review` (audit) — hierarchy, motion, states, mobile, anti-slop, not just "it appears". |

Violating the letter of the triage is violating its spirit: the predicate decides, not the vibe.

---

## Composition

Upstream: `void-ticket` produces the ticket and declares its conditional passes. Caller: `void-autopilot` runs this once per ticket in parallel worktrees, whole and once. Neither restates a pass of this cycle: it has one owner so a ticket gets the same standard however it was started. Native specialists own their bounded reviews.
