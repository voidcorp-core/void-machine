---
name: void-code-review
description: Use when a diff, branch or PR needs review before merge, or a change must be checked against its ticket. Not for plans (void-plan-review) or full security audits (void-security).
---

# void-code-review

One independent review of the committed result, bound to its acceptance criteria, exact commit
and base. The reviewer never edits and never decides whether to ship. The output is a receipt:
reviewer identity, subject, findings with their proofs, and each blocker's resolution.
Attribution: `.source`.

## Scope, then quality

Map each criterion to fulfilled, missing (incomplete or unproven) or exceeded. A missing
requirement and unauthorized behavior both block; necessary implementation details are not scope
expansion. A structural problem larger than the diff is a question plus a follow-up issue. Judge
quality only once the candidate conforms: read the whole diff by dimension, not by file:
correctness, tests, security, structure, readability, performance. A speed claim, a performance
budget or a change made for speed needs a measured number that passes
`references/performance-measurement.md`.

Read each hunk that weakens a proof: a test removed, skipped or focused; a snapshot regenerated
without its test; a placeholder; a test that cannot fail; acceptance text edited to match; product
code that branches on CI or test; a suppression pragma; `[skip ci]`, `continue-on-error` or
`--no-verify`; a timeout, retry or tolerance raised, a threshold lowered. Does it silence the
failure the proof exists for, or does a measurement or decision in the diff justify it?

Before reporting clean, check falsy values, side effects, call order before throws and widened guards.

## Evidence bar

- **`BLOCKER:`** a verified defect: wrong output, crash, race, data loss, skipped auth or
  validation, broken API or CLI contract, silent regression, or an unjustified weakened proof.
  It cites `path:line`, quotes that line, gives a reachable trigger with its trace, and confirms
  no caller, guard or type prevents it. Re-read each cited line before reporting.
  A missing test blocks only when a demonstrated behavior or regression risk lacks a proof.
- Drop guesses. Without that proof a concern is a **`QUESTION:`** or **`NIT:`**. One root cause
  is one finding. Never downgrade a verified defect.
- A mock does not prove production; a grep does not prove reachability.
- A bare "LGTM" is not a review: state what was checked.

## Reviewers

Use a fresh read-only reviewer in a worktree at the exact head, given the `base...head` diff as
data and both SHAs; check its `HEAD` and a clean `git status` before and after. Verify the real
invocation, its read-only mode and its identity; a missing identity is a recorded limitation.
Never present self-review as independent.

**Strict mode** is the final pass before a PR to `develop`, `main` or a release branch, and any
diff touching security, a migration or a protected path; under `void-autopilot`, only such diffs.
It needs the head built and its required tests seen passing. It adds a second model from the
other runtime in the same worktree: `codex exec --sandbox read-only -C <worktree>` from Claude
Code, `claude -p --permission-mode plan` from Codex. Plan mode stops the model's edits, not hooks:
the `HEAD` and `git status` checks guard the subject, not ignored runtime state. Run it on the
subscription login, with no API key variable in its environment. Its blockers meet the same bar in the same round. If the other
runtime is absent, report the limitation. Disagreements are surfaced, never averaged; the human
decides.

## Corrections

The author fixes each blocker or records a reasoned disagreement. Recheck only the corrections and
the affected behavior; a new blocker shows a correction regression or a defect in the original
scope. At most two correction batches; two review rounds under `void-autopilot`
(`docs/BOUNDED-REVIEWS.md`: a resumption or transport repair uses none).
Advisory findings never start a correction cycle. At the limit, report each open defect with its
cause and next action.

## Gotchas

- A worker without a subagent tool reviewed its own work; the gate stayed green (#324).
- The reviewer read the main checkout instead of the candidate worktree (#535).
- A documentation-only diff still needs the review (#456).
- A blocker on an older head is not stale: verify the correction on the new head (#612).
