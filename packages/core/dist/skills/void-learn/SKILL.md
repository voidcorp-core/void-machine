---
name: void-learn
description: Use when a project rule, recurring failure or harness gap needs capture. Route to project doctrine, a harness issue or no action; propose wording and obtain explicit agreement before writing.
---

# void-learn

Capture a lesson before its context evaporates, in the right place. Nothing is written or filed
without an explicit yes. Attribution: `.source`.

## Signals

Engage without being asked on: a stated rule ("always X", "never Y", "from now on", "remember
that"); a fix you recognize as already seen; a finished, verified cycle with a reusable lesson;
harness feedback (a missing skill, a wrong rule, a hook firing on legitimate work, a papercut).
Not for a one-off instruction, a question, plain information or vague future intent. Unsure
whether it persists? Ask; skipping beats spamming the doctrine.

## Route

State the lesson as a pattern ("X fails when Y"), not the instance; if one sentence cannot hold
it, drop it. Then ask: would it still apply in an unrelated project tomorrow?

| Answer | Destination |
|---|---|
| No, only this codebase | Project doctrine (A) |
| Yes, every project | Issue on `voidcorp-core/void-machine` (B) |
| True but trivial or one-off | Nowhere |

When the scope is ambiguous, ask which one the user meant; never guess.

**Mechanical or judgment?** A fixed pattern, a banned API, an import shape or a file location
becomes a deterministic check (lint rule, hook, CI job), proposed as its own change; the doctrine
entry then names it under `Enforced by`. Prose is for judgment no check can replace.

## A. Project rule

The doctrine is `PROJECT-DOCTRINE.md` at the root, or `.void/PROJECT-DOCTRINE.md` until its
migration; write to one, never both.

1. Scan the file for a duplicate or a contradiction first. Never merge or overwrite silently.
2. Propose in chat: target file, section heading verbatim (or `new: <kind>`), the wording in
   the imperative present, the user's reason, and what enforces it. On a duplicate, offer skip,
   replace or keep both; on a contradiction, show both and offer replace, refine both or skip,
   with the removal and addition shown for a replace. Otherwise offer yes, change wording,
   change section or skip.
3. Wait for an explicit yes (`yes`, `ok`, `go`, `vas-y`, `confirme`). A question, silence or
   "maybe" is not consent: ask again.
4. Append:
   ```markdown
   - **<subject>**: <wording>.
     - **Why**: <reason>.
     - **Enforced by**: <check, skill or manual review>.
   ```
5. Report the file and section; it applies from the next session or the next import. The user
   commits it as `docs(doctrine):`, never automatically.

A rule that contradicts a harness skill or the managed block of `AGENTS.md` is a decision for
`void-decide`, not a doctrine entry.

### Sections

This table is the only list of section kinds; `docs/PROJECT-DOCTRINE-FORMAT.md` shows their shape.

| Section | Use for |
|---|---|
| **Project context** | Domain facts (users, hosting, market). |
| **Domain language** | A term this team uses with one precise meaning. |
| **Quality bar** | What done or shipped means here. |
| **Hard rules** | Concrete, enforceable rules (logger, validation at every boundary). |
| **Forbidden patterns** | What this codebase paid for and will not reintroduce; cite the incident or ADR. |
| **Trade-offs already decided** | Pointers to decision records not to re-litigate. |
| **Open questions** | What is undecided, so the agent asks instead of guessing. |
| **Project-specific skill routing** | On this project, skill X triggers under Y. |

Pick the kind by meaning; if several fit, ask. Then place it by the file's own level-2 headings,
which the project may word differently: append under the one heading that names that kind, and
never create a second one. If none names it, create the table's name. If two could, or a heading
matches no row plainly, ask; never pick the closest string. The proposal names the heading
verbatim, so the human confirms where the rule lands.

## B. Harness gap or feedback

Infer the gap from the conversation; ask one short question only when it is truly unclear. File
only when it is **agnostic** (helps any consumer; a project quirk goes to A) and
**harness-worthy** (it would change a skill, hook, pack, CLI or doctrine line, and nothing
covers it).
In doubt, do not file: the ADR sweep behind issue #34 rejected all but one narrow correction.

Show the draft, then on a yes:

```bash
gh issue create --repo voidcorp-core/void-machine --title "<area>: <gap>" --label enhancement \
  --body "<what happened, evidence, source project (repo, SHA, path), shape of the fix>"
```

The tracker is the triage: taking the issue promotes it, closing it declines it. If `gh` is
missing or unauthenticated, say so and stop. A requested harness evaluation inspects concrete
failures and evidence and proposes a bounded change the same way; there is no automatic usage
audit, scoring or absence-of-use inference.

## End of a cycle

Once the cycle is verified done (the verification pass of `void-implement`), spend two minutes:
name the pattern, decide the scope, route to A, B or nowhere. Never on an unfinished cycle.

## Drop

A one-off, something an existing skill, rule or hook already covers, a lesson that is not a
generalization, or one that changes no future behavior. A clean doctrine is the asset.

## Limits

- No doctrine write, check, issue or PR without an explicit yes.
- This skill opens issues and PRs; it never merges them.
- Usage telemetry stays local (`.void/machine/runs/*/events.jsonl`); nothing is sent anywhere.
