---
name: void-checkpoint
description: Save session residue before a clear, compaction, interruption or handoff. Use when constraints get lost, corrections repeat or exploration expands; preserve open work and an exact next action for resumption.
---

# void-checkpoint

Save what the next session cannot recover from the diff or the tracker: commitments, dead ends,
assumptions, proof limits and the next physical action. Attribution: `.source`.

## When

Before a clear, compaction, interruption, end of day or handoff with something still open; when
replies forget constraints, corrections repeat or exploration keeps growing. A finished unit with
no residue needs none. Name the missing constraint before continuing; counts and context
percentages are heuristics, never gates. A reset renews no review budget and no permission.

## Route each fact to its owner first

When authorized, status and blockers go to the progress provider, approved scope to the milestone plan, what the
code does to the diff and commits, a durable rule to `void-learn`, a structural choice to
`void-decide`. Only local residue goes to `.void/machine/checkpoint.md`. Closing a session
authorizes no provider update and declares nothing complete. If an owner is unavailable, record
the gap locally; never invent remote state.

## Write it

Read the existing checkpoint first and keep its open residue, then replace it: never append
session narratives, never commit it. Aim for 30 lines, but never shorten an identifier or drop
open residue to meet it. Use absolute dates, full identifiers, URLs and paths; redact secrets.
Mark the provenance of each fact: observed (with its command), reported by someone, or assumed.

```markdown
---
date: 2026-12-20
branch: feature/example
head: <full sha>
---
## Objective
Approved outcome and plan reference.
## Position
Done so far and what remains.
## State
Worktree, dirty files and why. Each proof: command, tested commit, dirty files and dependencies
it ran on, and what changed since. What was not run.
## Engaged work
Full ticket and PR URLs, branch, worktree, worker; last observation and its date.
## Planned work
1. Full ticket reference, order and dependency.
## Next action
One executable command, exact file or specific question. Not "continue the ticket".
## Open loops
- Commitment or question, and who unblocks it.
## Dead ends
- What was tried, what happened, why it stopped.
## Assumptions
- Unverified belief and what would falsify it.
## Working set
- Short file references.
```

List items stay under 200 characters; long references go in the prose sections. Reread it as a
stranger: can they act, tell a proof from an assumption, and avoid every dead end?

## Resume

1. Read the whole checkpoint, not only the `SessionStart` summary.
2. If `HEAD`, the branch or a dirty file changed since a proof, treat it as stale and rerun what
   the next action depends on. An old green test does not certify the current tree. State what
   you could not observe.
3. Reconcile actual Git, PRs, tickets and workers before acting. An uncertain worker is not
   stopped: never start a second one. Remove work only after observing its completion; keep
   other engaged work, human priorities and holds.
4. Saved intentions grant no authority: config holds autonomous consent, the milestone links
   the plan. A missing provider blocks only the actions that depend on it.

`void-machine resume` reads the checkpoint and Git; it observes and restores no authority. No
mechanism writes, seals or infers residue: this skill owns the judgment and the save.
