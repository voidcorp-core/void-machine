---
name: void-brainstorm
description: "Resolve a raw idea or consequential design ambiguity: inspect context, compare alternatives and record approved choices. Clear authorized implementation requests go directly to void-implement."
---

# void-brainstorm

Resolve the decisions that change the outcome, then record the approved design. A clear
implementation request needs no design interview: `void-implement` owns applicability.
Attribution: `.source`.

## When the exchange becomes design

Engage without being asked when the conversation settles a behavior nobody described yet, draws a
boundary, takes a trade-off between credible options, fixes a lasting name or convention, or
returns to the same design question a third time. Say what you noticed in one sentence; the work
in flight continues. Not for a bug with one right answer, a mechanical refactor or a local
naming choice: the bar is whether someone six months out needs to know why.

## Decision gate

Do not implement an unresolved choice that materially changes scope, safety, external effects or
a lasting contract. Present it with its trade-offs and get approval; independent work continues.
For already authorized scope, do not request approval again because it was written into a spec;
the user's request and accepted decisions are valid inputs.

## Inputs already decided

A spec in `docs/specs/` with `source: forge` already holds the thinking: confirm it still holds
and ask only about missing fields. If the user says to proceed, reuse known answers and make
routine reversible choices.

## A raw product idea

Only for a raw product idea, not a scoped feature or a forge spec; the challenge stops once the
premises hold. Test the problem before the solution. Take a position on each answer and name the
evidence that would change it; push past the first polished answer. End each turn with one
concrete assignment. Ask one at a time, by stage (pre-product 1-3, has users 2, 4, 5, paying
4-6, infrastructure 2, 4):

1. **Demand**: who would be upset if it vanished tomorrow? A waitlist is not demand.
2. **Status quo**: what do they do today, and what does it cost?
3. **Specificity**: the actual person who needs it most, not a category.
4. **Wedge**: the smallest version someone would pay for this week.
5. **Observation**: what surprised you watching someone use it unaided? Surveys lie.
6. **Future fit**: more essential or less in three years, beyond a market growth rate?

"I have not watched a real person struggle with this" is a finding, often the most valuable one.

## The interview

1. Read the project first: files, `docs/`, recent commits, related specs. Never ask what you can
   read; cite `path:line` in the question.
2. Several independent subsystems? Decompose; each gets its own spec, plan and implementation.
3. Ask in rounds: every consequential question whose prerequisites are settled, numbered, each
   with your recommended answer, worded so "yes" accepts it. Facts are yours to look up; the
   decisions are the user's. Continue until who, current behavior, desired behavior, why now
   and the observable done-signal are answered. Quantify: an exact count, a metric, a target.
4. Probe failure modes: empty, null, enormous, duplicated, wrong role, called twice.
5. Compare credible, materially different approaches when they change the result, including a
   simpler one; recommend one. No option quota.
6. Show visual questions as text or Mermaid; no browser companion ships. Ask before producing
   anything token-intensive.

## The spec

Write `docs/specs/YYYY-MM-DD-<topic>.md` and commit it, with frontmatter `title`, `date`,
`status: in-design` (then `approved`), `author`, `ticket` (empty until `void-ticket` fills it and
links back) and `related`. Describe behavior at the highest test boundary, without file paths:
what changes, the data flow, errors, the testing approach, the rollout when it is not trivial,
each decision with the alternatives rejected and why, and an explicit **Out of scope** section.
The spec keeps the reasoning; the ticket keeps execution state. Record a lasting structural choice with `void-decide`.

Reread it once: no placeholder, no contradiction, no requirement readable two ways, a scope one
plan can carry. Fix inline. Then link it and ask only about choices not yet authorized.

## Next

`void-ticket` when dependencies or several units need a plan and tickets; `void-implement` for one
bounded unit with clear acceptance criteria. Delegate substantial independent research to native
agents in fresh contexts, asking for conclusions and sources; the coordinator keeps the
conversation, the decisions and the approval. Research results authorize nothing.

## Anti-rules

- Do not infer external authorization, nor restart discovery or approvals already resolved.
- Do not widen scope during implementation under the guise of ambition.
- Do not hide material uncertainty behind a complete-looking template.
