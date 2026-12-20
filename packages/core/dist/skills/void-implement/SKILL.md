---
name: void-implement
description: Use when taking a single ticket from ready through shipped at expert-team quality. Triggers on starting a ticket, taking an issue, or picking up a backlog item to execute.
---

# implement

One unit, from ready to shipped, at the level of a senior team. Interactive work and
`void-autopilot` both run this cycle.

An explicit user request with clear scope and acceptance criteria is an executable unit; no
ticket, spec or plan is required to begin authorized work. Scale the work to the change: KISS
and SOLID, TDD before new behavior, security at every boundary. Stop when acceptance criteria,
applicable proofs and independent review are satisfied. Preferences and optional improvements
never start another correction cycle.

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
  otherwise serialize. Count every child against the runtime's available slots.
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
   consumes no batch and resets nothing. At the limit, stop, and expose the cause, the owner
   and the next action. Never declare completion with an unresolved blocking defect.

## When to invoke

One ticket, issue or explicit request to ship. Not for slicing work into tickets or
writing one (`void-ticket`).

## The cycle

Run in order. ALWAYS passes never skip. A conditional pass skips only when its predicate is
false against the actual change; a ticket's declared passes may add one, never cancel one.

1. **Ingest** (ALWAYS). Read the complete request or ticket, acceptance criteria, affected
   contracts and blockers. Resolve only ambiguities that change the result, safety or scope.
   `void-brainstorm` for an open structural choice, `void-ticket` for dependent steps. For a
   tracker ticket: read status and relations, then set In Progress and assign before edits;
   stop if it cannot read or write. Under `void-autopilot`, reuse the coordinator's claim.
2. **Architecture pass** (IF a boundary, data model or public contract changes).
   `void-hexagonal-architecture`, `void-domain-driven-design`; a layer earns its place by an
   invariant, never by its name. `void-decide` only for a lasting structural choice.
3. **Source grounding** (ALWAYS). Read the owning contract, types and docs before the first
   line. Third-party: `void-source-driven-development`, docs of the installed version.
4. **Migration safety** (IF schema or migration). `void-migrations`; apply to dev/local before
   the tests. Production migrations run in CI on merge, never from this session.
5. **Advice** (IF consequential uncertainty, missing expertise or high-impact risk). Ask the
   specialist agent the risk needs, at most four at once;
   collect its actual response before code. Keep author-owned evidence obligations. Advice never replaces the final review.
6. **TDD implementation** (ALWAYS). `void-tdd`: red, green, refactor.
7. **Async + idempotency** (IF email, external side effect, job or single-use token).
   `void-async-safety`.
8. **End-to-end tests** (IF a changed journey crosses boundaries focused tests cannot prove).
   Extend the existing journey; never duplicate one.
9. **UX/UI pass** (IF a UI contract changes). `void-frontend-design`, `void-accessibility` on the
   affected controls, states and viewports, checked with `void-qa`. Its full review pass only for a
   new or redesigned journey.
10. **Security pass** (ALWAYS inspect; focused IF a trust boundary changes). `void-security`
    while designing; a final security review does not replace safe boundaries.
11. **Review** (ALWAYS). The independent review of the cycle above, through `void-code-review`.
    Judge economy of means: subtract before adding, one owner per rule, no patch at the wrong
    level. Only a demonstrated defect blocks.
12. **Verification before completion** (ALWAYS). Typecheck, tests and hooks of the affected
    scope, observed on the merged base; zero tests executed is red. Reuse proofs whose inputs
    are unchanged. A red test the diff touched or caused is yours, and so is an ambiguous one:
    fix it. Installed, invoked and passed are different claims; an unknown result is never
    passed. Map each criterion to done, partial, changed or unverified; code that handles a
    deliverable is not proof of it. Iterate in a draft PR on focused checks; once reviewed, mark
    it ready and wait for real required CI on that head; local success never replaces it. CI
    setup, on request only: `references/ci-feedback.md`.
13. **Dogfood** (IF a CLI command, hook, executable skill or output a person reads changes). Run
    it on the real repository, read-only, with its output quoted in the evidence. A fixture is
    not a dogfood, and "it did not crash" is not an observation. Name what cannot run here.
14. **Dispose of findings** (ALWAYS). A defect outside this unit blocks it and is fixed here,
    becomes the next unit, or is dropped. No ledger of dropped findings.
15. **Ship** (ALWAYS). Reuse or open the PR, attach the observed results (no checklist of N/A
    rows), move the ticket to In Review; Done only after merge and verification of the merged state. Bisectable
    conventional commits that say why, with the runtime's exact AI trailer. Under
    `void-autopilot` the worker is commit-only and follows that skill's worker contract; the
    loop's reviewer performs pass 11 on the exact head.

## Red flags

Never skip a pass whose predicate fired, even for a one-liner. Never put secrets, full prompts,
model responses or private source in tracker comments. Never complete a human gate or merge
without the declared human action.
`void-autopilot` calls this cycle and restates no pass.
