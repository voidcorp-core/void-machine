---
name: void-offline-first-mutation
description: Decide which mutations may be queued offline and preserve account ownership, durable capture, replay results and visible recovery. Reuse the project queue and server idempotency contract.
---

# offline-first-mutation

Use when a real workflow must accept a mutation without immediate server access. Do not require a durable queue for every write.

Reuse the project's established queue or persistence library. This skill does not provide an offline engine. Compose with `void-async-safety` for stable idempotency keys, bounded retries and explicit results; compose with `void-security` and the server entry point for authorization.

Confirm capture only after the storage transaction completes. On storage failure, preserve the input and show a recoverable error. Distinguish locally recorded, pending, syncing, committed and failed outcomes in the user experience. Transaction completion is not an absolute promise against eviction, user deletion or physical failure.

Bind queued work to its account and operation. Define what logout, account changes, expired authorization and schema changes do to pending work. Never replay one user's intention under another user's session.

The real queue must recover abandoned in-progress work and handle competing tabs or workers. The server must deduplicate concurrent replay at its durable boundary. navigator.onLine is a hint, not proof of server reachability. Retry and conflict policy follow the actual error contract; neither all 4xx nor all conflicts have one universal outcome.

When these behaviors change, exercise the existing queue with controlled response loss, restart, concurrency and account changes. Use real browser storage and the real server contract. Do not substitute a memory queue, source regex or webhook-wrapper test for this proof.

Keep the decision about acceptable loss, conflict resolution, user visibility and explicit abandonment with the product. Remove copied queue and database recipes instead of maintaining an incomplete second implementation.

Source provenance and version limits: see `.source`.
