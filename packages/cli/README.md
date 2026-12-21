# `voidmachine`

Install the [Void Machine](https://github.com/voidcorp-core/void-machine) development
harness for Claude Code and Codex. The npm package includes the CLI, core skills,
native agents and portable Node hooks. **Bundled project-local installation is the
default**; the Claude marketplace is optional. The shipped core assumes TypeScript
and web development. The whole catalogue installs in every project.

## Quick start

Requires **Node.js 26.12.1 or later** and npm/npx. Install and configure Claude Code
or Codex independently. Git is needed for repository-aware workflows and checks.
The harness needs no VoidCorp account; your runtime service has its own requirements.

```sh
cd my-project
npx voidmachine init --runtime both --no-interactive
npx voidmachine doctor
```

Use `--runtime claude` or `--runtime codex` for one runtime. If omitted, `init`
selects existing project footprints, or both when none exist. `init` asks no
question: the whole catalogue installs. `--no-interactive` is still accepted and
changes nothing.

The default `--source local` installs assets from the running CLI. npm may need
network access to acquire the package, but materializing bundled assets requires
no marketplace fetch or GitHub authentication.

Restart or reload the runtime and follow its project trust requirements, including
Codex's `.codex/` layer. Invoke local skills as
`/void-implement`, `/void-debug` or `/void-ticket` in Claude Code; use
`$void-implement`, `$void-debug` or `$void-ticket` in Codex. Discovery and automatic
selection depend on the runtime. These are conversation commands, not shell commands.

## Installed files and ownership

| Files | Purpose |
|---|---|
| `AGENTS.md` | Common instructions for both runtimes |
| `CLAUDE.md` | Claude's native `@AGENTS.md` import |
| `.claude/skills/`, `.claude/agents/` | Claude's local skills and native agents |
| `.agents/skills/`, `.codex/agents/` | Codex's local skills and native agents |
| `.claude/settings.json`, `.codex/hooks.json` | Selected runtimes' hook wiring |
| `.void/hooks/`, `.void/PHILOSOPHY.md` | Packaged hooks and universal doctrine |
| `.void/PROJECT-DOCTRINE.md` | Your project-specific rules |
| `.void/config.json` | Project commands, paths and testing modes |
| `.void/install-manifest.json` | Committed version and file hashes for restoration |
| `.void/machine/receipts/install-v1.json` | Local installation ownership receipt |

Runtime-specific files are installed for the selected runtimes. Claude-only
projects still receive common `AGENTS.md`; Codex-only projects need no `CLAUDE.md`.
Native agents include scoped reviewers such as `doctrine-critic` and
`security-engineer` on both runtimes.

Commit the manifest and project configuration. Generated runtime assets use
local Git excludes and can be restored from the manifest. Existing project text
outside managed instruction blocks, custom doctrine, private skills under distinct
names and unrelated settings remain project-owned. Shared configuration is merged.
Previously owned generated assets can be replaced during update or repair, even
if edited locally. Unowned collisions can be withheld or refused; inspect the
reported paths before deciding how to resolve them. `--force` is not a routine
update requirement. See [ownership and installation architecture](https://github.com/voidcorp-core/void-machine/blob/main/docs/ARCHITECTURE.md).

## Commands for a bundled project

### Update with a newer CLI

```sh
npx --yes voidmachine@latest update
npx --yes voidmachine@latest doctor
```

`update` uses the assets in the CLI that runs; it does not upgrade that executable.
For a controlled rollout, replace `latest` with the same exact released version
in both commands. Review the [8.0.1 migration note](https://github.com/voidcorp-core/void-machine/blob/main/docs/releases/8.0.1.md)
when moving from earlier releases.

### Restore or repair

For a fresh clone, use the exact `version` in `.void/install-manifest.json`:

```sh
npx --yes voidmachine@<manifest-version> hydrate
```

Replace the placeholder before running. `hydrate` refuses a different CLI version,
materializes assets and verifies hashes. It is a writing operation, including
when passed the legacy `--verify-only` flag. Shared file edits are preserved and
re-recorded, rather than treated as generated-file drift.

For an initialized consumer, add or refresh runtime wiring with its installed CLI
version (replace `<installed-version>` below):

```sh
npx voidmachine runtime list
npx --yes voidmachine@<installed-version> runtime add codex
npx --yes voidmachine@<installed-version> doctor
```

Use `runtime add claude` for Claude Code. The command refreshes an already detected
runtime and restores missing owned runtime assets; it also refreshes common
instructions. It has no `--force` option. Resolve reported conflicts explicitly.

In the harness source repository, use the guarded `update` path to retain canonical
documents. Explicit `hydrate` there requires `--preserve-doctrine`. Source validation
uses the separate [self-host workflow](https://github.com/voidcorp-core/void-machine/blob/main/docs/CONTRIBUTING.md).

### Status, health and freshness

```sh
npx voidmachine status
npx voidmachine doctor
npx voidmachine check
```

- `status` reports installation version and `installed`, `wired`, `fired`,
  `observed` runtime facts. Missing evidence is `unknown`. It writes a current
  `.void/machine/status.json` snapshot (schema 2), not a usage score. npm freshness
  is advisory and may be unknown when the registry is unreachable.
- `doctor` checks the local published installation: configuration, doctrine,
  file integrity, wiring and CLI/layout compatibility. It probes the installed
  hook runner in isolation, not a whole native agent session. Exit `0` means no
  installation blockers; `1` reports installation failures. Optional runtime
  capabilities can remain degraded. `--no-remote` is a compatible no-op.
- `check` compares remote versions for the installed channel. Bundled version
  authority comes from the receipt, or the committed manifest on a fresh clone.
  `check --doctrine` explicitly compares marketplace doctrine.

Doctor does not repair files. Its retired `--fix` and `--dry-run` flags exit `2`.
Doctor and local install/update also advise on owned files exposed to Biome or
Knip without editing analyzer configuration. Local hook coverage depends on the
runtime invoking its hooks; retain project tests, CI and runtime permissions.

### Optional channels and further workflows

`init --source marketplace --runtime claude` explicitly selects Claude's plugin
channel and checks GitHub CLI authentication and marketplace access. Use Claude
Code's native plugin discovery to find the installed plugin's skill invocation
names. This channel is not required for the local installation above.

`install --global` is a separate Claude plugin escape hatch under
`~/.claude/plugins/harness/`; it does not perform project initialization. Prefer
`init` for project configuration. A global npm CLI installation, if desired, is a
separate operation from this plugin command.

Run `npx voidmachine --help` for the command inventory. The
[workflow guide](https://github.com/voidcorp-core/void-machine/blob/main/docs/CHEATSHEET.md),
[mission policies](https://github.com/voidcorp-core/void-machine/blob/main/docs/POLICIES.md)
and [autopilot authority](https://github.com/voidcorp-core/void-machine/blob/main/docs/AUTOPILOT-AUTHORITY.md)
cover session workflows, delegation and explicitly authorized autonomy. Installation
alone grants no autonomous merge or deployment permission.

## Migration notes

The complete release's [compatibility note](https://github.com/voidcorp-core/void-machine/blob/main/docs/releases/8.0.1.md)
covers the Node requirement, doctrine-path migration and command removals.
Generated `cheatsheet` exports are removed; use the workflow guide and native
skill discovery. Existing exported files remain yours.

### Stack packs retired

There are no stack packs. Every project receives the whole core catalogue; stack
traps live in the core skill that owns their concern. The `add`, `remove` and `list`
commands are removed. `init --pack`, `--all-packs` and `--replace-packs` only print
a warning. `init` removes a legacy `packs` key from `.void/config.json`
and keeps every other field. The six retired `harness-<stack>@voidcorp` entries
are dropped by exact name only while `voidcorp` points at the official repository;
a private source keeps them, and every other plugin stays. Update removes unchanged
receipt-owned pack skills and preserves modified copies. On the marketplace
channel, `update` also removes the `packs` key, the retired plugin entries and each
pack skill file of the 28 that v8.0.1 shipped when the receipt or the manifest
records it with the same bytes, in place under the project (never through a
symlink). It never removes a file no record lists, and removes a folder only once
empty. It drops those paths from both records first; when a record cannot be
written, no file is removed.
`check` and `doctor` report what remains for you to remove by hand. Most retired pack skill names resolve
to their successor in the historical-name register. The four PWA skills
(`install-prompt-ux`, `manifest-checklist`, `offline-first-mutation`,
`service-worker-strategy`) retire without a successor. The pack hooks
(`no-db-in-components`, `require-img-alt`, `no-process-env-in-app`) and the pack
runtime exports (`Result`/`Option`/`pipe`, `withWebhookSafety`) are not replaced.

### Unwired hook removal

Eight optional shell scripts are removed from the core and CLI packages. Native
manifest hooks remain active. Manual Git hooks or scripts may still call the removed
files; inspect those calls and preserve custom copies before upgrading. No consumer
or global cleanup is supplied here. See the [retirement evidence and migration limits](https://github.com/voidcorp-core/void-machine/blob/main/docs/UNWIRED-HOOK-RETIREMENT.md).

### Security skill consolidation

`void-security-guidance` and `void-security-audit` are replaced by `void-security`.
Invoke the new name after reloading the runtime. Both daily security defaults and
Void audit safeguards live there; full audits require Cloudflare's separately
available `security-audit` dependency. The declaration does not install or verify it.
Update removes unchanged receipt-owned predecessor files, preserves modified or
unowned files, and installs the new skill. Review any preserved old custom copy
before invoking it. The external bare name belongs to its provider, not to Void's
historical name register. The `security scan` CLI remains available and unchanged.

### Decision records: breaking command removal

`decisions new`, `decisions check` and `decisions render` are removed. Remove calls
from scripts and CI. Write Markdown with light frontmatter through `void-decide`:
a stable unique identity, title, date, status and optional supersedes references.
Keep historical records, IDs, metadata and links. Material changes create a new
record linked to its predecessor; wording and link corrections use normal Git commits.
The projects view and separate conformance capability retain their parsing limits.

## Evaluation and usage retirement (breaking removal)

The `mission usage-bind`, `mission usage-unbind`, `mission advisory-start` commands
and `mission inspect --usage` option are removed. Use ordinary `mission inspect`
for mission verdicts and `agents status` for observed workers. The eval workspace
and root `pnpm eval` script no longer exist; optional scenarios and historical
reports remain in the [historical evaluation harness](https://github.com/voidcorp-core/void-machine/blob/main/apps/eval-harness/README.md).

The `@voidcorp/hook-runner` invocation-health exports are removed:
`cachedInvocationAlert`, `refreshInvocationVerdict`, `invocationAlert`, `journalFingerprint`,
`installedSkillNames`, `resolutionVerdict`, `livenessVerdict`, `replacementFor`,
`withSuccessor`, `ResolutionVerdict` and `LivenessVerdict`. Consumers should remove
usage-based health calls; no replacement absence-of-use heuristic is provided.
Doctor retains installation and runtime wiring diagnostics. Existing journals and
caches remain untouched; startup no longer reads or refreshes invocation alerts.

## Graph, audit and score retirement

Breaking removal: the CLI no longer accepts `graph` (including project,
knowledge, impact, owners, tests-for, path, live, build and check variants), `why`
or `audit`. The `void-graph` and `void-audit` skills, graph studio, bundled graph,
frozen certification and local `backlog:index` generator are retired.

The public `@voidcorp/harness-graph/project` API and root package exports are
removed from the workspace and release inputs. Consumers must remove those
imports or stay on an earlier release that supplies them. There is no compatible
replacement API; this change does not unpublish historical releases.

Use Git and repository search for navigation, and the compiler, linter and
applicable tests for verification. These do not reproduce graph topology,
automatic impact analysis or test selection. Do not narrow verification by
claiming the removed graph has established the affected scope.

`status` now reports installation receipt/version and detected runtime facts
(`installed`, `wired`, `fired`, `observed`), with unavailable evidence shown as
`unknown`. Its current `.void/machine/status.json` snapshot is schema version 2;
readers must stop expecting `score` or `capabilities`. `doctor`, Projects UI,
project discovery, checkpoint/resume and canonical mission/review/worker proofs
remain available.

No command removes historical graph caches, custom knowledge files, score
history, usage logs, reports or local backlog exports as part of this retirement.
Old files are historical inputs owned by the user, not a reason to recreate the
removed engine. Installation/update retains the existing ownership/conflict
rules for shipped assets. Previously owned generated assets can be restored from
the package; keep custom content in project-owned files rather than editing them.

## License

MIT.
