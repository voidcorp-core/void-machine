---
schemaVersion: 1
id: "adr:abd190be-15bd-47da-b7b1-3ea2ffa7aaf0"
createdAt: "2026-12-08T13:08:20.000Z"
title: "Give specialists ten turns and the diff as data"
status: accepted
deciders: ["folpe"]
---

# Give specialists ten turns and the diff as data

## Context

Specialist contracts declared `maxTurns` 2 or 3. The value came from the v3 spec
sketch and was never measured; the 2026-08-30 expert-team plan asked to re-evaluate
it from measurement once specialists stopped exploring. An audit of one month of
sessions (2026-11-06 to 2026-12-08) found 27 launches relaunched before they
returned a report, and reviews graded `degraded` because the budget ended before
the touched files were read. Codex receives the same number as an instruction.

The rendered instructions also told every specialist it was handed a context pack.
Only canonical `mission dispatch` builds one. An ad hoc reviewer had no pack and,
being read-only without a command tool, could not run `git diff`.

## Decision

- Every core contract declares `maxTurns: 10`: the diff, the touched files in a few
  parallel batches, one or two searches and the answer take eight to nine. A test
  refuses a shipped contract below eight.
- The change reaches a specialist as data: a context pack, or the exact
  `base...head` diff with both SHAs, inline or in a file named by absolute path
  (`void-orchestrate`). Without it the specialist returns `degraded` with
  `diff not supplied` instead of searching.

## Alternatives

Grant `Bash` to reviewers so they run `git diff` themselves. Rejected: it widens a
read-only, allowlisted agent to arbitrary commands to solve a transport problem
the caller already owns.

## Reversal cost

Low: contract values and one rendered paragraph.
