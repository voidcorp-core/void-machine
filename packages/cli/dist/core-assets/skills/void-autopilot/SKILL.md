---
name: void-autopilot
description: Runs the delivery loop - picks ready tickets, runs void-implement in isolated worktrees, reviews each change independently, lands it on a local branch and ends with one pull request a person merges. Use to drain a backlog autonomously.
disable-model-invocation: true
---

# autopilot

A loop that carries ready tickets to one pull request. Up to four workers each implement one
ticket in its own worktree. An independent reviewer reads each change. The coordinator lands a
reviewed and verified change on a local integration branch by fast-forward. At the end it opens
one pull request; the CI, then a person or the merge queue, decide. The autopilot never merges
remotely. See `adr:559cdd1c`.

**Attribution**: see `.source`.

## What this skill does NOT do

- It owns no ticket cycle: every worker runs `void-implement` whole, once per ticket.
- It never merges a pull request, arms auto-merge, joins a merge queue or pushes a worker branch.
- It never lands a protected path (see Protected tickets), never closes or deletes a ticket, and
  never touches the deploy branch or repository settings. Credentials need `void-security`.

## Consent and scope

The run takes no argument. Its sole authority is `.void/config.json` `autopilot` with
`schemaVersion: 3` and an explicit boolean `enabled` (`docs/AUTOPILOT-AUTHORITY.md`); anything
else refuses autonomous selection. Never migrate consent automatically.

Resolve `progress.provider/scope/states` through native tools: the native project and milestone,
whose milestone links the approved plan. Read the plan, each complete ticket, its blockers and
human holds before admission; membership grants nothing. A missing scope, plan or provider stops
selection; local Git work stays available.

## The scripts

Two scripts in `scripts/`, Node and Git only, each printing one JSON line (exit 0 ok, 1 refused
with a `reason`, 2 usage or Git error), run from the coordinator checkout. Their state lives in
`$(git rev-parse --git-common-dir)/void-autopilot/`, never versioned, never written by hand.

`<base>` is always the remote-tracking ref of the integration branch (`origin/develop`). Never
move the local base or deploy branch during a run: the shared-state check then refuses every
ticket in flight. `<branches>` names those local branches (`develop,main`).

| Command | What it guarantees |
|---|---|
| `integrate.mjs start --integration <i> --base <base>` | the local integration branch exists at the base |
| `integrate.mjs worker --ticket <id> --branch <b> --integration <i> --path <dir> --protect <branches>` | the worker worktree starts from the integration tip, refuses every push, and its shared-state baseline is recorded once |
| `integrate.mjs review --ticket <id> --branch <b> --integration <i> --path <dir>` | a detached worktree at the exact head for the reviewer, the files, the protected hits and the hunks that weaken a proof |
| `integrate.mjs record --ticket <id> --head <sha> --integration-tip <sha> --path <dir> --writer <id> --reviewer <id> --verdict <file>` | an immutable verdict from a reviewer distinct from the writer, whose worktree stayed untouched |
| `integrate.mjs verify --path <worktree> -- <command>` | a green run of the project's checks on the exact commit, with a clean tree before and after |
| `integrate.mjs land --ticket <id> --branch <b> --integration <i> --expect-tip <sha>` | fast-forward by compare-and-swap, only with every guard below |
| `integrate.mjs frontier --base <base> --integration <i>` | the tickets already landed, from their `Void-Ticket` trailers |
| `integrate.mjs sync --integration <i> --base <base> --expect-tip <sha>` | the integration branch takes a base that moved, by a merge commit built without a worktree; a conflict refuses |
| `integrate.mjs isolate --ticket <id> --branch <b> --integration <i> --base <base> --target <branch>` | a new branch holding this ticket's change alone on the base, for a protected ticket's pull request |
| `integrate.mjs publish --base <base> --integration <i>` | the final branch touches no protected path and every ticket on it has a recorded landing |
| `fingerprint.mjs after --ticket <id> --branch <b>` | the shared Git state is the baseline and the branch reached no remote |

`land` refuses unless all hold: the head contains the integration tip read with `--expect-tip`;
a commit of the branch carries `Void-Ticket: <id>` and none names another ticket; no protected
path is touched; a green verification of that exact head is recorded; the shared Git state is unchanged and the branch reached no
remote; and a clean verdict holds the head. A verdict recorded on an earlier head still holds
only when the change is byte for byte the same (`git patch-id --verbatim`) and the integration
commits since that review touched none of the ticket's files. Otherwise review again.

Protected paths: the floor in `integrate.mjs` (`.github/**`, `.void/**`, `.agents/**`,
`.claude/**`, `.codex/**`, Git hooks, `AGENTS.md`, `CLAUDE.md`, this skill, ...) plus the patterns of
`.void/protected-paths` and `autopilot.protectedPaths`, both read from the integration tip, never
from the worker's branch. Nothing removes from the floor.

## The loop

1. **Start.** Read consent and scope. Name the integration branch `autopilot/<milestone>` and run
   `start` with `<base>`. On resume, read `frontier` first.
2. **Select.** The curator ranks at most sixteen ready entries from the approved plan, each with a
   footprint (the files and areas it will touch). A vague ticket goes through `void-ticket` first.
   Preserve human priorities and assignments.
3. **Seat.** Up to four tickets in flight. Disjoint footprints run in parallel; colliding ones,
   lockfiles and migrations run in sequence. For each seat: claim the ticket (In Progress,
   assigned), run `worker`, then delegate a native agent in a fresh context with the complete ticket, its
   worktree and its branch, as the delegation rules of `void-implement` say.
4. **Implement.** The worker runs `void-implement` whole in its worktree. It is commit-only: no
   push, no pull request, no tracker move past In Progress, nothing written to the Git state the
   repository shares (stash, tags, notes, remotes, config). Each of its commits carries the
   trailer `Void-Ticket: <id>`. Before returning, it merges the current integration tip into its
   branch (`git merge --no-edit <i>`) and re-runs its checks.
5. **Verify.** Run `verify` on the worker worktree with the command that mirrors the project's CI.
6. **Review.** Run `review` with a path per head, `<worker path>-review-<first 12 of head>`.
   Delegate `independent-code-reviewer` as a native agent, fresh and read-only, in that
   worktree, with `reviewSubject` (the ticket, `<base>`, the head, the acceptance criteria hash)
   and `reviewScope` (general, or the targeted blockers on round 2), so every finding comes back
   classified and its receipt names the head as `reviewedCommit`; give the diff, the criteria and
   the weakening list as data. A diff touching security or a migration also gets the second model
   of `void-code-review` strict mode. Save the JSON answer outside every worktree and the
   autopilot state, then run `record`. `changes-requested`,
   or `blocked` with blocking findings, goes back to the worker as a batch; after a second blocking
   round, the ticket goes to a person. Remove the review worktree once `record` answered.
7. **Land.** Read the integration tip, then run `land --expect-tip` with it. On refusal, act on its
   reason:
   - `merge the integration tip`, a missing `Void-Ticket` trailer, commits of other tickets,
     nothing to land, or a review of this head that blocks: back to the worker;
   - no clean verdict: review;
   - no green verification: verify;
   - a moved tip: read it again;
   - the integration branch checked out in a worktree: detach or remove that checkout;
   - a protected path: Protected tickets;
   - a changed shared state, a pushed branch, a worker worktree gone or accepting pushes, an
     unreadable record, or a step already recorded: a person, with the parts named.
   Never work around a refusal with direct Git.
8. **After landing.** Move the ticket to In Review, remove its worktrees, ask the curator to refresh
   the affected entries, and tell the workers in flight that the tip moved.
9. **Finish.** When nothing is ready or a person asks to stop, let the tickets in flight land or
   go to a person, then run `publish`. Push the integration branch from the coordinator checkout
   and open one pull request into the repository's integration branch. Its body lists each ticket
   with its reviewed head and the advisories kept. Never merge it. A ticket moves to Done only when
   that pull request is merged.

## Protected tickets

A ticket whose change touches a protected path does not land. Its branch started from the local
integration tip and carries every ticket already landed, so never push it. Run `isolate` with a
target such as `<branch>-protected`, push that branch from the coordinator checkout and open a
pull request for it alone, naming the protected files; a person reviews and merges it. A ticket
that does not apply on the base goes to a person. It does not count as landed, so dependent
tickets wait. Once it is merged, fetch, read the integration tip and run `sync` with the updated base, then tell the
workers in flight that the tip moved.

## Worktrees

A worktree lives in `${VOID_WORKTREES:-${XDG_DATA_HOME:-$HOME/.local/share}/git-worktrees}/<repository>/<branch>`,
never under `/tmp` nor in the repository. Reuse the branch's worktree from `git worktree list`.
Remove it with `git worktree remove` only once its ticket landed; an interrupted run keeps it.

## The reviewer

Only what is wrong or dangerous blocks, with the evidence `void-code-review` requires; everything
else is advisory. A verdict that contradicts its findings, an unclassified finding, or a reviewer
that could not judge (`degraded`, or `blocked` on limitations alone) is no verdict: delegate once
more, then hand the ticket to a person. Round 2 checks round 1's blocking
findings and what the correction touched; it opens no new general reading. Advisories stay in the
recap and the final pull request; they create no ticket on their own.

## Conflicts

The worker merges the integration tip into its branch. A mechanical conflict it resolves and
re-runs its checks. Before calling a conflict semantic, the coordinator reads the accepted
decisions; only incompatible intentions they cannot reconcile go to a person, with the concrete
behaviour and a recommendation. Dependent and colliding work waits; independent work continues.

## Resuming

No state lives in the session. After a restart, rebuild from the tracker, `frontier`, the landing
and review records, and `git worktree list`. A ticket with a branch or a worktree is in flight:
resume its worker, never seat a second one. A landed ticket is never redone. A ticket whose state
is ambiguous goes to a person. Use `void-checkpoint` for the local handoff.

## Stopping

**Drain**, asked or reached when nothing is ready: take nothing new, finish what is in flight,
then Finish. **Now**: stop seating and stop the workers; nothing remote needs undoing. The recap lists what landed, what waits and why, the advisories,
and the time each ticket took, written from observed state.

## Red flags

| Rationalization | Reality |
|---|---|
| "The checks are green, I can merge the final PR" | The autopilot never merges. The CI, then a person or the queue. |
| "Only formatting changed since the verdict" | Whitespace is code in Python, YAML and Makefiles. A new patch-id needs a new review. |
| "`land` refused, a quick `git merge` will do" | A refusal is the guard working. Act on its reason. |
| "The protected file is a one-line change" | A protected path goes to a person, whatever its size. |
| "I remember which worker had which ticket" | Rebuild from the tracker, `frontier` and the worktrees. |

Upstream, `void-ticket` writes the tickets. The final merge and the promotion to the deploy
branch belong to people.
