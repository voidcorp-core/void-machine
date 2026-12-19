---
schemaVersion: 1
id: "adr:43044d2a-3c1b-4119-bce7-20d08d8c3786"
createdAt: "2026-12-08T01:06:22.000Z"
title: "Claude execution fields travel in harness.yaml and are added at install"
status: accepted
deciders: ["folpe"]
supersedes: []
---

# Claude execution fields travel in harness.yaml and are added at install

Amends [A skill file is agnostic](2026-08-19-skill-file-is-agnostic--31ca9a60-43aa-4dd1-800e-766030e3a15e.md)
(`adr:31ca9a60-43aa-4dd1-800e-766030e3a15e`), which stays in force for the source file.

## Context

The agnostic decision dropped every Claude Code field from `SKILL.md` and rejected adding them at
install "as unnecessary once the field count reached zero". A real need now exists. Claude Code
runs a skill in a forked subagent when its frontmatter says `context: fork` (optional `agent`):
the subagent receives the skill as its prompt, without the conversation, and only its summary
returns. Heavy task skills whose result alone matters (a retro, an audit) then stop filling the
main context with the files and command output they read. The official validator still refuses
both fields, and Codex has no equivalent.

## Decision

A skill declares Claude execution in its `harness.yaml`:

```yaml
claude:
  context: fork
  agent: Explore   # optional; Claude Code defaults to general-purpose
```

The manifest schema accepts exactly these two keys, with `context` required and equal to `fork`.
The Claude installer appends them to the end of the installed `SKILL.md` frontmatter. Everything
else stays as the agnostic decision set it: the source file, the Codex copy and exports carry
only the specification fields. Fork only a skill that carries a task; a skill of rules forked
returns nothing useful.

## Consequences

Positive:

- Task skills can run in Claude subagents without giving up the portable source.
- The install manifest hashes the staged file, so the injected copy is what `doctor` verifies.

Negative:

- The installed Claude `SKILL.md` is no longer byte for byte the source for a skill that declares
  the block. Tests pin that exception to the appended fields.
- The plugin channel serves `packages/core/dist` as is, so a skill installed through it runs
  inline. That channel is secondary; the npm install is the primary one.
- A forked skill cannot ask the user mid-task or see earlier decisions; its prompt must say what
  to return to the main session.

## Alternatives considered

- **Put the fields in the source `SKILL.md`.** Simplest, and the plugin channel would fork too.
  Rejected: every export and Codex copy would carry Claude fields, and the corpus would fail the
  official validator again.
- **Ask for a subagent in the skill body.** Portable, but the model decides whether to delegate,
  and the skill content is already loaded into the main context before it does.

## Reversal cost

Low. Delete the `claude:` blocks and the schema key; the installer then writes the source again.
