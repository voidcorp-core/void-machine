# Worktrees

The universal invariant lives in [PHILOSOPHY.md](PHILOSOPHY.md#git-worktree-placement-and-lifetime):
where a working worktree lives, when it is reused, and that it belongs to the ticket, not to the
run. This document describes how the autopilot loop applies it. No terminal, editor or
presentation adapter chooses a worktree location or authorizes removal.

## Current source and published installation

Before assigning implementation, the coordinator checks the fetched `origin/develop`
and uses its current integrated source as the base, preserving existing ticket work.
A historical checkout is reference material, not the active implementation workspace.
A dirty or divergent base is archived or reconciled deliberately, never overwritten.

Check three independent facts: the current npm `latest` release, the selected CLI's
`--version`, and `.void/install-manifest.json`'s version and file hashes. Source package
versions describe the checkout; they do not upgrade its installed floor. If the
published release is newer, the coordinator updates the CLI and runs that published
CLI's `update --dry-run`, then `update`, reviews and commits the installed floor.
Repeat this maintenance after a new publication before beginning work with that
release. A missing registry/version check is reported as unknown, never called latest.

Use the published package for `.void/hooks/`; current-source `self-host sync` remains
isolated. Preserve source-owned AGENTS/CLAUDE and canonical `docs/PHILOSOPHY.md`, and
verify the installed copy against that canonical doctrine. Check the actual installed
runtime adapters and hashes separately from self-host. Workers remain commit-only:
CLI installation and updates that touch shared Git state belong to the coordinator.
This is an explicit maintenance procedure, not an automatic updater or a claim that
existing runtime sessions reload instructions without restart.

## One worktree per ticket

When the autopilot seats a ticket, `void-autopilot`'s `scripts/integrate.mjs worker` creates the
ticket's worktree at the durable location the invariant names, from the local integration tip, or
reuses the one `git worktree list` already shows for that branch, before the worker starts.
That worktree refuses every push through its own per-worktree config. The worker never chooses its location. A worker relaunched
on the same ticket gets the same worktree; when the worktree is gone, it is recreated from the
branch, because the branch and its commits are the record.

A worktree isolates the working tree, the index and `HEAD`, and nothing else. What the repository
shares across its worktrees (the config and its includes, `refs/stash`, tags, notes, remotes, the
local base and deploy branches, hooks) is what a unit must not touch. `scripts/integrate.mjs
worker` records the baseline once, and `land` refuses the ticket when `scripts/fingerprint.mjs`
finds it changed or the worker's branch reached a remote.

## Controlled mission and review roots

The coordinator creates the controlled mission once, from the assigned checkout:
`void-machine mission start --title <ticket-id> --ticket <full-frozen-ticket> --json`.
It hands the returned ID to the writer, which runs `mission dispatch` there and
retains the same identity through corrections and resume. The ticket may live only
in that checkout under `.void/machine/tickets/`; it need not be copied to the main tree.
The resolved installation root owns the mission plan and journal.

Run `autopilot review --ticket <id> --pr <n> --head <sha> --round <1|2>
--mission <canonical-id> --worktree <assigned-path>` from the coordinator checkout.
`--worktree` is optional and defaults to that checkout; a relative path resolves there.
The assigned tree must belong to the same Git repository and hold the exact candidate
HEAD and frozen ticket bytes. The coordinator keeps its own programme, review rounds,
locks and verdict records, which `next` and `merge` read. Review evidence is collected
in the separate detached checkout at the exact head. Repeat the same arguments while
awaiting the reviewer; the existing attempt retains its deadline.

Title-only missions remain available for simple work. Controlled dispatch and review
refuse a missing plan with `MISSION_CONTROLLER_PLAN_MISSING` before starting a review
attempt. Preserve the existing journal; never fabricate a late plan or create a second
mission to bypass refusal. Invalid plans, changed tickets and stale subjects also refuse.

## Removal after an observed merge

A worktree is removed only once its pull request is observed merged on GitHub: a pull request
armed, queued or gone from a list is not a merge. Removal is an unforced `git worktree remove`,
so Git itself refuses a tree that became dirty. A worktree with useful ignored evidence keeps that
evidence first, even when Git reports it clean. An interrupted run leaves its worktrees in place;
unmerged work is never removed with them, and branches are never deleted by the loop.

## Verification and storage

Real Git tests create only synthetic, uniquely owned fixtures under durable user
data storage, record HEAD/index/staged/unstaged/untracked-byte proof, then remove
those fixtures after saving evidence. This explicit test teardown does not authorize
cleanup of development worktrees, useful local evidence or shared caches. Session
and display resource closure never triggers Git removal or global pruning; see
[NATIVE-SUPERVISION.md](NATIVE-SUPERVISION.md).

Sources: [Git worktree](https://git-scm.com/docs/git-worktree),
[Git reference validation](https://git-scm.com/docs/git-check-ref-format), and
[XDG base directories](https://specifications.freedesktop.org/basedir/latest/).

### Preserving project doctrine across installation

Init, re-init and update preserve customized PROJECT-DOCTRINE bytes, including
line endings. Install manifests keep observed file hashes separate from the optional
`projectDoctrineTemplateSha256`, which comes from the delivered package template.
Refreshing an existing doctrine requires both equality with that template digest
and unchanged observed bytes. Legacy manifests without template provenance preserve
the existing file conservatively; an observed hash alone cannot establish that the
harness authored user content. A proven untouched seeded template can still refresh.
