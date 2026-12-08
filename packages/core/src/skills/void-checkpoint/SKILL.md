---
name: void-checkpoint
description: Save session residue before a clear, compaction, interruption or handoff. Use when constraints get lost, corrections repeat or exploration expands; preserve open work and an exact next action for resumption.
---

# checkpoint

Preserve what the next session cannot recover from the diff or tracker: commitments,
dead ends, assumptions, evidence limits and the next physical action. Keep each fact
with its authoritative owner. Attribution and adaptation history: `.source`.

## Choose the boundary

1. For a separate subject, save any open residue before starting a fresh session.
2. For long work on the same subject, condense around its objective and constraints.
   Save useful residue before compaction; a reset must not erase unresolved work.
3. When replies forget constraints, corrections repeat or exploration keeps expanding,
   identify the missing constraint or unresolved question before continuing. Consider
   a focused compaction or fresh session with the failed attempts and lessons preserved.
   Correction counts and context percentages are unproven heuristics, never gates.
4. Use `void-orchestrate` for bounded investigation in a fresh context. It owns
   delegation, fallback and isolation. Retain findings and evidence references,
   not full transcripts. A reset does not renew review budgets or permissions.
5. Save before an interruption, end of day or handoff when something remains open.
   A finished unit with no residue needs no checkpoint.

Use the runtime's available session controls; `/clear` and `/compact <focus>` are
Claude Code examples, not portable commands. Checkpoint creation is explicit.
There is no automatic threshold reminder, semantic writer or end-of-session audit.

## Route state first

| Fact | Authoritative owner |
|---|---|
| Status, assignee, blockers and execution links | Declared progress provider |
| Approved scope and plan | Native milestone plan link; config for autonomous authority |
| What the code does | Diff and commit messages |
| Durable rule or preference | Doctrine through `void-learn` |
| Structural choice with a credible alternative | Decision through `void-decide` |
| Local residue and intended next physical action | `.void/machine/checkpoint.md` |

Write to an available owner first when authorized, then reference it. Preserve
required human approval for shared writes. Closing a session authorizes neither a
provider update nor a declaration that the unit is complete. If an owner is unavailable,
record the gap locally; do not lose residue or invent remote state.

## Write the checkpoint

1. Read the existing checkpoint before replacing it. Keep relevant manual residue,
   open commitments and exact work references. Cover any argument supplied by the
   human alongside other useful residue.
2. Record the repository, branch, HEAD, worktree and uncommitted files, with the
   reason each remains dirty. Keep the objective and position within the approved plan.
3. Bind proofs to the command, tested commit or exact tree, and relevant dependencies.
   Say what was not run and what has changed since a proof. A successful old test
   does not certify the current tree.
4. Record failed approaches: what was tried, what happened and why it stopped.
   Label unverified assumptions and what would falsify consequential ones.
5. Preserve open commitments, blockers, unanswered questions and human decisions.
   Name who or what can resolve each one. Include engaged work and planned intentions
   with full ticket, PR, branch, worktree and worker references when applicable.
6. Give exactly one next physical action: an executable command, precise file to
   inspect or specific question to resolve. “Continue the ticket” is insufficient.
   This action does not select authoritative progress or grant permission.
7. Use absolute dates, exact versions and explicit names. Never shorten identifiers,
   URLs or paths to satisfy a list budget. Redact secrets and private source from
   shared destinations; reference them through their authorized owner.

Replace `.void/machine/checkpoint.md`; do not append session narratives or commit
this machine-local file. Saving has no network dependency. An unavailable provider
blocks only actions requiring its verification, not the local checkpoint.

## Format and review

Use Markdown sections and frontmatter. `ResumeBundle` reads them leniently; any
subset is valid. `Engaged work` and `Planned work` preserve multiline prose and long
references. Older list fields have a 200-character item limit, so use the prose
sections for full work references.

```markdown
---
date: 2026-12-08
branch: feature/example
head: a1b2c3d
---

## Objective
Approved outcome and plan reference.

## Position
Completed phase and remaining outcome.

## State
Repository/worktree, dirty files and why; commands, tested tree and proof references.

## Engaged work
- Full ticket/project URL, PR URL, branch/worktree, worker identity and mission reference.
  Last observation and date; uncertainty, dirty files and proof limits.

## Planned work
1. Full ticket reference, intended order and dependency.

## Next action
Read the referenced work and reconcile actual tickets, PRs, Git and workers.

## Open loops
- Commitment or question, with who or what unblocks it.

## Dead ends
- Attempt, observed result and reason it stopped.

## Assumptions
- Unverified belief and what would falsify it.

## Working set
- Short file reference; keep long work references in prose sections.
```

Read the result as a stranger: can they take the next action, distinguish proofs
from assumptions and avoid repeating a dead end? Check that saved observations
claim no authority over the provider, config, diff or doctrine. Read it back with
`void-machine resume` when available; the command observes, it does not restore authority.

## Resume from observations

1. Read the complete checkpoint needed for the task, even when `SessionStart`
   supplies only its bounded 4,000-character summary and full-file reference.
2. Reconcile actual Git, PRs, tickets and workers before acting. An uncertain worker
   is not known stopped; never duplicate it. Preserve other engaged work.
3. Remove completed work only after observing completion. Respect changed intentions,
   actual dependencies, human priorities and holds. Removing a planned ticket closes
   nothing remotely and deletes no worktree.
4. Refresh affected evidence. The date/branch/HEAD diagnostics expose drift; they
   do not certify test freshness. State unknown or inaccessible observations explicitly.
5. Follow the actual mandate and permissions. Config alone declares autonomous
   authority; the native milestone links its approved plan. Saved intentions and
   historical programmes grant none. Missing provider information blocks dependent
   actions only; independent authorized work can continue.

`mission-engine` owns parsing and `ResumeBundle`; `hook-runner` reads checkpoint and
Git at `SessionStart`. Legacy mechanical blocks are ignored. These mechanisms never
write, lock, seal or revise semantic residue, infer dead ends or reconstruct lost
post-checkpoint decisions. This skill owns the human-guided judgment and local save;
`void-orchestrate` owns fresh investigation and referenced synthesis.
