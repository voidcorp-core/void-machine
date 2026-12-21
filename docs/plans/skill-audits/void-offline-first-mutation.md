---
skill: void-offline-first-mutation
pack: harness-pwa
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-offline-first-mutation

The skill retains the contract for local capture, visible outcomes, recovery and account ownership.
The existing queue owns persistence; the server and `void-async-safety` own safe replay.

| Removed guidance | Better owner or evidence |
| --- | --- |
| Capture queue, sync loop and React form recipes | Existing persistence library and actual queue tests; no second incomplete engine |
| Read-before-insert server recipe | Server authorization and atomic durable idempotency boundary |
| Fixed backoff and permanent treatment of almost every 4xx | `void-async-safety` plus the actual error and retry contract |
| UUID v7/ULID requirement and blanket React Query exclusion | Stable operation identity; supported persistence and rehydration of the chosen library |
| Universal server-wins policy | Product conflict resolution and acceptable-loss decision |

## Evidence and limits

Preparation inspected the removed code; it did not execute a queue, server or consumer journey.
The example could strand `syncing` work, admit competing claimants and mix accounts.
It left backoff unapplied and could hide unknown handlers or business failures.
These are inspection findings, not new runtime reproductions.

idb 8.0.3's `put` shortcut already awaits `tx.done`; that path did not omit transaction completion.
Completed IndexedDB transactions do not promise survival of every physical failure, eviction or user deletion.
Capture confirmation and recovery from storage failure stay explicit in the skill.
Changed behavior must be exercised with real storage, response loss, restart, concurrency and account changes.
A memory queue or an unrelated webhook test cannot establish those guarantees.
No such proof is claimed here; source and version context are in `.source`.

## History

The June 2026 audit attributed the pattern to Solaar, Stripe, RxDB and WatermelonDB.
It excluded CRDTs, rejected a bundled runtime and raised a generic dead-letter UI as an open question.
This adoption adds neither runtime nor UI. Solaar was not inspected during the December audit;
its reputation does not establish the safety of a copied example. Removal follows tool ownership and concrete gaps, not non-use.
