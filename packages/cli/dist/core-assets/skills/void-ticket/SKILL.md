---
name: void-ticket
description: Use to plan or slice approved work. Writes the plan for several units, cuts tickets with dependencies, searches the tracker first, then creates and links. Also for a single ticket from a spec or decision.
---

# void-ticket

Turn decided work into tickets an agent can execute without asking. Record decisions already
made; never invent scope. This skill stops once the plan and tickets exist: it never starts
implementation, and research it delegates approves nothing. Downstream, `void-implement` runs one
ticket and `void-autopilot` drains a milestone. Attribution: `.source`.

Not a prerequisite: an explicit user request with clear acceptance criteria goes straight to
`void-implement`. Create tracker work only when asked or required by the authorized scope. For an
already authorized scope, do not request approval again for slicing or wording; ask only for a
new consequential choice, a wider scope or a declared human gate.

## Ingest

Read, in order: the approved spec, the approved plan, brainstorm decisions, this conversation,
the applicable ADRs.
A spec with `source: forge` is ready: ingest its variables, design and critique; list what a
partial one lacks as open questions. A missing load-bearing decision goes back to
`void-brainstorm`; do not guess it.

## Slice

Cut tracer bullets: each ticket is a thin, complete path through the layers it touches, verifiable
on its own and small enough for one fresh context. Prefactoring comes first. A wide mechanical
change runs expand, migrate in batches, contract, each batch its own ticket blocked by the expand.
Give each ticket its blockers; a ticket with none can start now.

Whenever the work has several units, dependencies or a continuity need, write the plan at
`docs/plans/YYYY-MM-DD-<topic>-plan.md`, independent units included:

```yaml
---
title: <topic>
date: YYYY-MM-DD
status: in-progress  # in-progress, executing, done
spec: docs/specs/YYYY-MM-DD-<topic>.md  # or quote the explicit request when there is no spec
ticket: <tracker id once created>
high_risk: false  # payment, auth, production data migration, secrets or PII, LLM with user input
---
```

Then a goal paragraph and an **Execution handoff** table: stable order key, title, dependency
keys, estimate, human gate. Each unit names its verification gate, the observable check that
must pass. With no tracker, keep a **Resume point** (next step, completed with commits, pending)
instead. With `high_risk: true`, recommend `void-plan-review` before execution.

## Search the tracker before you write

Query on the **subject**, never on the title you are about to write: DEV-591 "unstable test suite" and
DEV-561 "test contention" shared no word and the same question. Try several phrasings and include
closed tickets. Read an overlapping ticket in full, since its reasoning is the value: DEV-591
recommended what DEV-561 had forbidden. Then either enrich it when the subject is the same, or,
only when the scope is deliberately disjoint, create a linked ticket naming the difference in one
sentence. Never merge two tickets on your own. Say what you searched. If the
tracker is unreachable, say so and keep writing.

## Admit findings

A defect noticed along the way is compared with the unit in progress: it blocks it (fix it
inside), beats it (it becomes the next unit), or loses (drop it, and say in one line what it lost
to). Record only evidence that cannot be rebuilt, as one line with the command that replays it.
A reading nobody asked for and an ambition claim are not admitted. Incoherent prose, inside a
skill, between skills, or between a skill and its code, is a defect like any other.

## Write the ticket

Describe behavior, not procedure, so it survives refactors: current behavior, desired behavior,
key interfaces and contracts, testable acceptance criteria, **out of scope**. Use file paths only
in the opening link line. State edge cases and constraints that change the result; leave routine
investigation and local choices to the implementer.

Close the link both ways: the ticket opens with the spec and plan paths, and their `ticket:`
field gets the new id in the same change. The reasoning stays in the repository, the state in the
tracker. With no tracker, say so and stop after the plan and its resume point.

Use native fields: the team's T-shirt estimate, existing type labels, project and milestone,
`blockedBy` dependencies, priority. Split oversized work. Never change workspace configuration or
invent a taxonomy.

## Native milestone

After a multi-ticket plan is approved, put its tickets and dependencies in the native project and
milestone, read the membership back, and link the plan from the milestone. Preserve human
priorities, assignments and holds. An ambiguous arrival stays visible and unadmitted; a provider
failure stops only dependent operations.

Automatic selection also needs the config authority of `docs/AUTOPILOT-AUTHORITY.md`:
`schemaVersion: 3`, boolean `enabled`, `progress.provider/scope/states`. Scope is an opaque native
locator. Creating tickets, membership and checkpoint intentions grant no consent; never create or
migrate that authority here.
