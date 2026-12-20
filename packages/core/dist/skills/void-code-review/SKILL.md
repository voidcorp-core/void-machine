---
name: void-code-review
description: Use when a diff, branch or PR needs review before merge, or a change must be checked against its ticket. Not for plans (void-plan-review) or full security audits (void-security).
---

# code-review — voidcorp craftsman edition

A review first checks that the change conforms to its accepted scope, then judges the quality and
consequences of the change. This skill frames the review; specialized agents and the native
`/code-review` command do the deep passes.

**Attribution**: see `.source` in this directory.

---

## Goal

One independent review of the committed result, bound to its task, acceptance criteria, exact
commit and base. The output is a receipt: reviewer, subject, conclusions, proofs, and the
resolution of each blocker. The reviewer never edits and never decides whether to ship.

## Accepted scope first

Compare the committed result and its evidence with every accepted criterion: fulfilled, missing
(including incomplete or unproven), or exceeded. Identify behavior outside the accepted scope.
Missing requirements and unauthorized additions are equally blocking: cite the criterion or
boundary, the evidence and the resolution condition. Necessary implementation details are not
scope expansion; suggestions to broaden the mandate stay advisory.

Do not start the quality dimensions while the candidate is nonconformant. Keep this result in
the same review receipt, with the same reviewer and correction budget.

## Six dimensions, in order

A correctness issue blocks regardless of structure; a performance smell does not block when the
first four are clean. Review dimension by dimension across the whole diff, not file by file:
cross-file defects (a service changed without its repository, a schema without its consumer) hide
in a linear walk.

1. **Correctness**: claims, edge cases, error paths. With `void-tdd` and `void-debug`.
2. **Tests**: a failing test before the code, real code over mocks, behavior names. With `void-testing`.
3. **Security**: trust-boundary validation, secrets, SQL, untrusted LLM input. With `void-security`.
4. **Structure**: boundaries, layering. With `void-hexagonal-architecture`, `void-domain-driven-design`, `void-refactor`, the `doctrine-critic` agent.
5. **Readability**: names, exhaustive switches, `any`, `as`. With `void-functional`.
6. **Performance**: obvious smells only; measured claims come from the project's perf tooling.

Accessibility, observability and LLM cost ride inside these dimensions. Spend attention where
defects cost the most: an upstream contract flaw outweighs a local nit. The bar for a blocker is
"would shipping this without the fix be wrong?".

## Prefixes

- **`BLOCKER:`** must be fixed before merge: a demonstrated defect, or a missing proof of a
  concrete risk. It names the violated criterion, consequence, evidence and resolution condition.
  A missing test blocks when a demonstrated behavior or regression risk lacks an adequate proof.
- **`NIT:`** optional. Style and naming are at most a nit (the project formatter and linter own them).
- **`QUESTION:`** may become a blocker if the answer reveals a defect. A structural problem larger
  than the diff is a question plus a follow-up issue, never a blocker on this PR.
- **`PRAISE:`** rare, explicit.

A bare "LGTM" is not a review: state the dimensions checked and the findings.
No hook counts review comments; report counts from the review itself when needed.

## Independent reviewer

Prefer an available runtime different from the writer: native `/code-review` (`low` to `ultra`)
or `codex review`. Verify its real invocation and read-only permissions. Pin it to a worktree at
the exact commit. A canonical mission's authenticated envelope stays authoritative. Record a
missing native identity as a provenance limitation; never relabel a same-runtime session or
accept self-review as independent.
Hand an independent reviewer the `base...head` diff as data, with both commit SHAs (see the
review cycle of `void-implement`).

Disagreements between reviewers are surfaced, never averaged. The human decides.

## Corrections

The author fixes each blocker or records a reasoned disagreement. After each correction batch,
verify only the corrections and the affected behavior; reuse unaffected conclusions. Never
restart the general review. A new blocker must show a correction regression or a concrete defect
in the original scope.

Budget: `void-implement` allows at most two correction batches; under `void-autopilot`, two
review rounds in total (initial plus one corrected head), see `docs/BOUNDED-REVIEWS.md`.
Incomplete review, resumption and transport repair do not consume or reset it. Advisory findings
never start a correction cycle. At the limit, report unresolved defects with cause and next action. The
orchestrator may request one independent opinion on a disputed point without reopening the review.

## Modes

| Mode | When | Posture |
|---|---|---|
| **strict** | PR to `main`, `develop` or a release branch; final pre-PR pass | All dimensions; blockers fail; results and proofs retained; native `/code-review medium`, `ultra` for high stakes |
| **souple** | In-progress feedback on a feature branch | Dimensions at the user's discretion; native `/code-review low` or `medium` |

Strict mode requires the head built and its required tests observed passing; a failing required
proof or invalid subject prevents acceptance.

## Gotchas

- **A worker without a subagent tool silently reviewed its own work.** The gate stayed green
  (#324). If you cannot convene an independent reviewer, say so; never present self-review as the
  review.
- **The reviewer read the wrong checkout.** Run from the main checkout, it saw that checkout's
  HEAD and untracked files instead of the candidate (#535, fixed in #539). Bind the review to the
  assigned worktree and check its `HEAD` is the exact commit.
- **Documentation-only diffs still need the review.** A text-only change closed with an empty
  reviewer panel, and only merge admission caught it (#456).
- **A blocker on an older head is not stale.** When the commit changed after a negative verdict,
  the mission tried to close again instead of dispatching the correction (#612). Verify the
  correction on the new head before accepting.
- **Correction rounds that restart the general review burn the budget.** Re-reviewing everything
  after each fix, or counting advisory findings and transport retries, exhausted rounds without
  new defects (#389).
