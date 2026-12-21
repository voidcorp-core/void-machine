---
name: void-claude-md
description: Author a lean, runnable CLAUDE.md (or AGENTS.md). Only universal instructions; defer detail to docs; push style to linters and certainties to hooks. Use when writing or auditing a project CLAUDE.md.
---

# void-claude-md

CLAUDE.md and AGENTS.md reach the model as context it weighs, not configuration it obeys. Every
line competes with every other line on every turn, so each one must earn its place. Official
guidance: under 200 lines per file; aim near 60. Attribution: `.source`.

## What it holds

- How to run the project: install, build, test, dev, and the one command that proves a change.
- The architecture in one or two sentences, enough to orient.
- Project invariants that no tool enforces yet.
- Pointers to the docs that hold the detail.

## Route each instruction to its strongest enforcer

| Instruction | Home |
|---|---|
| Style, formatting, naming, import order | Formatter and linter config |
| Must happen every time | A hook |
| Permissions, attribution, environment | `settings.json` |
| Example code | A `path:line` reference to the real code |
| Long process, runbook, deep architecture | A doc reached by a pointer |
| One area of the repo | A path-scoped `.claude/rules/` file with narrow `paths:`, or a nested `AGENTS.md` for Codex |
| Config values, directory layout, `--help` output | Nowhere: the agent reads them (the run commands above stay) |

What stays is what no file reveals: a team habit nobody wrote down, why a choice was made, a
trap the config hides.

## Pointers

A pointer names the material and the condition for reading it:

```markdown
Read `docs/migrations.md` before touching a migration.
```

Lead with the word that triggers it, one trigger per case. When the agent misses the material,
sharpen the pointer's wording first; inline the material only if sharpening fails.

## Add or change a line

Stop at the first step that handles the change:

1. **Fix it below the file**: a check, a hook, a clearer error or a script.
2. **Earn its place**: run a fresh session without the line; if it already behaves, stop.
3. **Edit, do not append**: change the line that already covers the idea.
4. **Pick its home** from the table above.
5. **Rule, not story**: state the rule once; the history that motivated it belongs in the commit.

Guardrails are the exception to brevity: destructive writes, data sent off the machine and paid
calls each keep a short explicit line in the file.

## Write each line

- **Positive**: state the behavior wanted ("write one-line comments"). A prohibition makes the
  forbidden behavior more available; keep one only as a hard guardrail, paired with its
  positive target.
- **Not a no-op**: a line the model already follows by default says nothing. Test it against the
  default by running the file, not by debate; delete the whole sentence. A word too weak to beat
  the default (*be careful*) needs a stronger word, not more words.
- **Runnable**: every command succeeds on the first try from a clean checkout. An aspirational
  command teaches the agent to distrust the whole file.

## Audit

For each line ask: would removing it cause an error? If not, delete it. Then route each survivor
by the table, check every command from a clean checkout, and prune what went stale. An `/init`
draft is a draft: generate, then cut hard. A healthy file gets shorter over time.

The harness writes the CLAUDE.md files it ships under this skill; `void-learn` decides whether a
lesson becomes a line, a check or a doc.
