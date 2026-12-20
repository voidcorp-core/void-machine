---
name: void-retrospective
description: "Use when asked for a retro or a look back over a window (\"weekly retro\", \"since the last release\"). Turns git, PR and run-log signals into decisions for void-learn."
---

# retrospective — voidcorp craftsman edition

`void-learn` captures one lesson the moment it appears. This skill looks back over a **window**
(a week, a cycle, since a release) to find the patterns no single moment shows. It reads and
reports; it changes no code and writes nothing into doctrine.

**Attribution**: see `.source`.

## Goal

A short report that ends in concrete improvement decisions, each backed by evidence from the
window. Observations, never scores: no focus score, streak or ranking of people.

The window comes from the request ("since v8.0.0", "last sprint"). Without one, use the last
14 days and say so in the report. Under Claude Code this skill can run in a forked subagent
that cannot ask questions or see the conversation: everything it needs is in the request and
the repository, and the report is the only thing that returns.

## Signals

Compute them with the script in this skill's directory, run from the repository root, then
read the evidence behind the numbers:

```bash
node <skill-directory>/scripts/signals.mjs --since "<date or ref>" [--until "<date or ref>"] [--exclude "<regex>"]...
```

It prints JSON from `git log` (merges excluded): commit-type mix, hotspots and recurring-fix
files with their changed lines, the files with the most changed lines (`largest`), test vs
production changed lines, reverts.

Add what the script cannot see when the source exists:

- **PR sizes**: `gh pr list --state merged --search "merged:<since>..<until>" --limit 500 --json number,additions,deletions,title`,
  with both bounds as dates.
- **Skill activations**: `.void/machine/runs/*/events.jsonl`, events `runtime.tool.started` with
  `subject: "skill:<name>"`.

What each signal suggests: a fix-heavy mix points at a root-cause gap (`void-debug`); a file
fixed several times is a design smell, not coincidence; a falling test share is the signal that
matters most; large PRs point at slicing (`void-ticket`); each revert is a candidate prevention.

## Output

1. **Window**: dates, commit and PR counts, signals with their evidence (path:count, ratios, examples).
2. **Decisions**: for each signal worth acting on, one concrete change (a test, a refactor, a
   hook, a convention). Not "do better".
3. **To route**: list the decisions that generalize, for the main session to take to `void-learn`,
   which owns the HITL write. Do not write them yourself.

## Gotchas

- **Generated files swamp hotspots and line counts.** Committed bundles, catalogs and mirrors
  (`dist/`, `.void/knowledge.json`, bundled hooks) once outweighed real work by 600 000 changed lines in the harness repository.
  They lead `largest` on a first run: rerun with one `--exclude` for each.
- **Merge commits distort the type mix.** In the harness repository, about 40 % of subjects over one month
  were "Merge pull request". The script excludes merges; a manual `git log` does not.
- **The type list is open.** `build`, `perf`, `ci` and `wip` appear in real history. Report them;
  do not fold them into `other`.
- **`gh pr list` stops at 30 results by default.** Always pass `--limit`, or the PR signal
  covers part of the window without saying so. An open-ended `merged:>=<date>` also counts PRs
  merged after a past window.
- **Codex sessions log no skill activation.** Zero activations in `events.jsonl` under Codex
  means "not observable", not "unused".
- **Old telemetry paths are dead.** `.void/runs/`, `usage.log`, `activations.jsonl` and
  `outcomes.jsonl` are no longer written. Old files may still exist on disk; do not read them as
  current.

## Boundaries

- Reads only durable sources: git, the forge, `.void/machine/`. Never third-party tool telemetry.
- Proposes decisions; `void-learn` decides where a lesson belongs and writes it with confirmation.
