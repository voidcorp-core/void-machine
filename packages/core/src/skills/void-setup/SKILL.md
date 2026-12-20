---
name: void-setup
description: "Use to install, complete or check the harness in a project: propose the packs the repository's evidence supports, give the pinned install command, write instructions, doctrine and hooks after agreement, and report gaps with their repair."
disable-model-invocation: true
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

## Update notice

`scripts/version-check.mjs` runs at the start of a Claude or Codex session, through the fixed
command in `scripts/version-hooks.json`. Once a day at most, within two seconds, it compares the
release tag pinned in `skills-lock.json` with the source's latest GitHub release. It skips CI,
spawned workers, a dirty tree and an unpinned install; offline, it says nothing.
When a newer release exists, it adds a notice with the exact command. Relay it to the person and
wait for an explicit yes. Then run the command, verify the project and commit the skills and the
lock together. `npx skills update` keeps a tag pin; only `add <source>@<new tag>` moves it.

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

## 5. Write the project files

After the install, preview from the repository root what setup writes, with the agreed runtimes:

```sh
node <skill-directory>/scripts/configure.mjs --runtimes claude-code,codex
```

It reports `create`, `update`, `unchanged` or `skip` for each file and writes nothing:

- `AGENTS.md`: the managed block between `<!-- void:begin -->` and `<!-- void:end -->`.
  The text outside it stays the person's.
- `CLAUDE.md` (Claude Code): a block importing `AGENTS.md` and `PROJECT-DOCTRINE.md`.
- `PROJECT-DOCTRINE.md`: created once, never overwritten.
- `.claude/settings.json` and `.codex/hooks.json`: the secret guard and the update notice.
  Other settings and hooks stay; an older harness entry is replaced.
- `.githooks/pre-commit` and `git config core.hooksPath .githooks`: the project's own `lint` and
  `typecheck` (or `type-check`) scripts, through its package manager. Nothing is installed. When
  husky, lefthook, the pre-commit framework, another `core.hooksPath` or any active hook already runs
  Git hooks, setup leaves them alone and names it. Without such a script, no pre-commit is proposed.
- `.github/workflows/checks.yml` (GitHub only): the project's `lint`, `typecheck`, `test` and `build`
  scripts after a lockfile install, npm or pnpm, with pinned actions and read-only permissions. The
  whole file is managed while its first line starts with `# void:managed`; delete that line to own
  it. Other workflows, the npm placeholder `test` script and an unknown default branch are named in
  `notes`, not guessed.

Show the preview, wait for a yes, then run it again with `--write`. A `skip` names a file to fix
by hand: unbalanced markers, a symbolic link on the path, or settings it cannot merge without loss. The guard is
wired only when `void-security` is installed, because its loader refuses every call without it.
Relay the `notes`: Codex runs project hooks only in a trusted project, after `/hooks` review, and
`core.hooksPath` is local, so each clone sets it once.
Running it again completes what is missing and changes nothing else.

## 6. Check

When the person asks whether the harness is wired, after an install or an update, or when a rule
that should have fired did not, run from the repository root. Without `--runtimes` it checks the
runtimes the project shows (`.claude` or `CLAUDE.md`, `.codex`); name them when in doubt:

```sh
node <skill-directory>/scripts/check.mjs --runtimes claude-code,codex
```

It writes nothing and exits 1 when something is wrong. Each entry of `findings` is a `problem`
with its `repair` command: `configure.mjs --write` for a project file setup would write,
`npx skills add` pinned to the locked source for a skill in `skills-lock.json` that is not
installed, or a fix by hand. A guard entry left in the settings after `void-security` went away is
a finding, because it refuses every tool call. A pre-commit or a workflow the person owns is a note.
Give the person the broken items with their repair commands, then healthy in one line. Never run
a repair without their yes. Standard tools stay the project's: check does not look for them.

## Composition

- Prove the installation works before claiming it, as the verification pass of `void-implement` requires.
- `void-claude-md` owns instruction files when the person asks to write or trim them.

**Attribution**: see `.source`.
