---
name: void-setup
description: "Use to install or complete the harness in a project: analyse the repository, propose the base and the stack packs with their evidence, and give the exact pinned install command after agreement."
---

# setup

Install the harness the way the project needs it, never more. The person decides; this skill
gathers evidence, proposes, and states the exact command.

## 1. Analyse

Run from the repository root:

```sh
node <skill-directory>/scripts/analyze.mjs
```

It prints JSON and writes nothing:

- `signals`: dependencies across the root and one level of workspaces, workspaces, the files the
  pack signals name, a `.void/` directory from an earlier harness, runtime folders, instruction
  files, and the `void-setup` entry of `skills-lock.json`.
- `proposals`: each pack the evidence supports, with the signal behind it.
- `command`: the pinned install command, or `commandError` when it cannot be built.

Deeper workspace globs are not expanded. Read them yourself when `workspaces` looks incomplete.

## 2. Stop where setup does not apply

- `legacyHarness: true` means an earlier harness owns files here. Migration is a separate,
  authorized step. Report it and stop; do not install over it.
- `commandError: source must be pinned to a release tag` means the lock has no release tag.
  Install `void-setup` itself from a tagged release (`owner/repo@vX.Y.Z`); never pin a branch.
- Any other `commandError` names a wrong pack, runtime or option. Fix the input and run again.
- `unreadable` lists project files that are not valid JSON. Report them; do not guess their content.

## 3. Ask only what the evidence leaves open

1. Confirm each proposed pack, citing its evidence. Offer a pack only on evidence or on request.
2. Confirm the runtimes. The default is Claude Code and Codex; never add an agent nobody chose.
3. Name existing instruction files (`AGENTS.md`, `CLAUDE.md`). They stay; the person's text wins.

## 4. Propose, then wait

Show the final pack list and the exact command, rebuilt with the agreed choices:

```sh
node <skill-directory>/scripts/analyze.mjs --packs react,server --runtimes claude-code,codex
```

Run the command only after an explicit yes. A proposal is not consent. After it runs, show
`skills-lock.json` and the new `.agents/skills` and `.claude/skills` entries for the commit.

## Composition

- `void-verify` owns the proof that the installation works before claiming it.
- `void-claude-md` owns instruction files when the person asks to write or trim them.

**Attribution**: see `.source`.
