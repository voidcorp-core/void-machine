---
name: void-async-safety
description: Idempotency by design. At-least-once with consumer dedup. Signature verify, replay window, idempotency keys, outbox, bounded retries, DLQ. Use for async/webhook/job/cron code.
---

# async-safety — voidcorp craftsman edition

The network is unreliable. Webhooks redeliver. Jobs restart mid-run. Crons stack when one runs slow. Without idempotency by design, every re-delivery becomes a corruption risk. This skill codifies the patterns so handlers are safe by construction.

**Attribution**: see `.source`. Foundation: Stripe webhook patterns + Outbox pattern (Microservices.io) + Pat Helland "Life Beyond Distributed Transactions" + Bryan Cantrill on distributed failure modes.

---

## At-least-once is the default

Assume every message can be delivered N times. The consumer handles dedup.

Deduplication prevents repeated admission within its scope and retention window.
It does not make an external effect atomic with a completion record. Design that effect
for retries, including a crash after success but before completion is persisted.

---

## Choose the execution boundary

1. Identify the caller's required result, actual response deadline and execution limit.
   Keep work inline when it can reliably finish within that budget.
2. Use a durable job when work must survive the response, failure or process termination.
   A detached Promise does not transfer durable responsibility. Await durable acceptance.
3. Choose event-driven, scheduled or operator-triggered execution from the trigger.
   A one-off operation may need only an approved runbook, not a new queue.
4. Name who owns eventual completion, retry exhaustion and recovery before returning success.
   Carry validated identity and trace context; jobs cannot depend on request cookies.

Use the consumer's existing queue or scheduler. Core supplies decisions, not a job SDK,
engine, lock implementation or universal latency threshold.

## Webhook safety — the canonical pattern

Every webhook handler does FOUR things, IN THIS ORDER:

1. **Verify authenticity and replay policy** using the provider contract (authenticated timestamp when available)
2. **Check idempotency key** (claim atomically; if already processed, return success without re-processing)
3. **Handle the event** (business logic)
4. **Mark idempotency key as completed** (or release on failure for retry)

The `pack-nextjs` provides a `withWebhookSafety()` wrapper:

```typescript
import { withWebhookSafety } from '@voidcorp/pack-nextjs/async';

const handleWebhook = withWebhookSafety({
  verify: (req) => verifyStripeSignature(req, env.STRIPE_WEBHOOK_SECRET),
  dedupKey: (event) => event.id,                  // Stripe event ID
  store: stripeIdempotencyStore,                  // injected
  handler: async (event) => handleStripeEvent(deps, event),
});

export async function POST(req: Request): Promise<Response> {
  const outcome = await handleWebhook(req);
  return Response.json(outcome.body, { status: outcome.status });
}
```

The wrapper owns verify → claim → handle → mark and returns a typed outcome; the HTTP
adapter maps its status and body. Verification and handling return `Result`, not an
untyped event or success by absence of an exception. Signature verification belongs to
the provider SDK adapter passed as `verify`; it runs before any claim or business effect.

### Replay window enforcement

The verifier must use the provider SDK's authenticated delivery metadata and freshness policy.
For Stripe, check the signed delivery timestamp through its SDK; do not reject an old
business event merely because its creation time is old. Retries are new signed deliveries.
The wrapper has no `replayWindowMs` option and supplies no universal five-minute policy.
A verifier failure is rejected before deduplication or business handling. Providers without
a signed timestamp require their documented replay/deduplication policy, not a fabricated
timestamp check. See the provider references in this skill's `.source`.

### Provider contract and HTTP response

Verify the original raw request body before decoding or normalizing it. Use the provider's
official verifier and installed SDK contract; translate its result into the wrapper's `Result`.
Validate the verified payload and authorize its business effect. Zod alone proves neither
authenticity nor authorization, deduplication or durable acceptance.

Load only the provider you actually use; these are conditional differences, not dependencies:

| Provider | Verification and recovery decision |
| --- | --- |
| Stripe | Official SDK verifies the signed delivery timestamp and raw body; use `event.id`. Live retries last up to three days; sandbox schedules differ. Manual redelivery also affects retention. |
| Resend | Resend SDK or Svix verifies raw body and Svix headers; preserve the delivery ID. Consult its retry schedule separately. |
| GitHub | Verify its signature contract and retain the delivery ID. Failed deliveries are not automatically retried; arrange recovery from delivery records. |
| Internal sender | Specify authenticated metadata, stable key, replay policy, acknowledgment and retry owner together. A key merely seen is not completion. |

The shipped wrapper returns 400 for verifier failure, 500 for handler/store failure,
and 200 for completed work or a completed duplicate. Preserve its typed status/body.
Pending claims and uncertain completion never become successful duplicate responses.

If the handler instead enqueues work, its success means **durable acceptance**, not that
business processing finished. Confirm the queue/outbox accepted responsibility before
acknowledging; define a separate completion and recovery path. Do not equate an HTTP
status with a universal retry instruction: provider behavior decides redelivery.

### Banned

- State mutation BEFORE signature verification.
- Hand-rolled signature check (use the wrapper / the provider's official lib).
- In-memory `Set` for dedup (lost on process restart).
- Ignoring the provider's authenticated freshness policy when one exists, or omitting durable event deduplication.

---

## Idempotency keys — port + store

The exported `IdempotencyStore` in `@voidcorp/pack-nextjs/async` owns this contract:

- `tryClaim` atomically claims a new key. `already-processed` means **completed**, never
  merely received or in progress. A pending claim returns a retryable store error.
- A failed handler releases its claim. A failed completion write returns non-success and
  releases for retry. Release failure never turns the operation into success.
- The consumer provides a durable adapter; the harness does not ship a Redis/Postgres store.
  Tests may use an in-memory implementation of the same contract.
- A claim cannot make an external effect atomic with its completion record. Use a shared
  transaction/outbox where possible, or make the business effect idempotent by the stable
  event key. After an uncertain completion, a retry may execute the handler again.

Do not implement deduplication as "inbox row exists → acknowledge": an unfinished row
must remain retryable. Keep this contract at the existing wrapper and durable adapter boundary.

### Deduplication retention

Choose retention from the provider's automatic and manual redelivery windows and the
business invariant. The wrapper passes `dedupTtlMs` (default seven days) to the
store; the durable adapter must enforce that retention. Override it when the
provider contract or business invariant requires a longer window.

---

## Outbox pattern — for "DB write + external notification"

When a business operation must (a) update the DB AND (b) notify an external system, doing them in sequence creates an inconsistency window:

```typescript
// banned (without outbox)
await db.transaction(async (tx) => {
  await tx.insert(orders).values(order);
});
await stripe.refunds.create({ charge: order.chargeId });
// if Stripe call fails, DB has the refund record but Stripe doesn't
```

### With outbox

The DB write AND the "event to publish" sit in the SAME transaction:

```typescript
await db.transaction(async (tx) => {
  await tx.insert(orders).values(order);
  await tx.insert(domain_events).values({
    aggregate_id: order.id,
    event_type: 'OrderRefunded',
    payload: { chargeId: order.chargeId, amount: order.amount },
  });
});

// later: a background dispatcher reads domain_events and publishes
//        (the consumer owns that dispatcher and its recovery policy)
```

If the transaction commits, the event is durable. If it fails, neither happened. The dispatcher retries the publish until success.

The consumer owns the outbox schema and dispatcher; neither pack ships them.
Use `void-migrations` for schema changes. Bound dispatch attempts and retain failed
publications for recovery; an outbox still requires idempotent downstream effects.

---

## Fail-soft outbound HTTP — for a third party you don't control

The outbox is for a write that **must** eventually happen. The mirror case is a **read** on the request path that you can survive without: an FX rate, a recommendation, an enrichment lookup. A synchronous call to a vendor you don't control must never be allowed to hang or fail the whole request when that vendor is slow or down.

```typescript
// banned: no timeout, no fallback — a flaky vendor takes down your request
const rates = await fetch('https://fx.example/rates').then((r) => r.json());

// fail-soft: bounded time + graceful degrade
async function getRates(cache: RatesCache): Promise<Rates> {
  try {
    const res = await fetch('https://fx.example/rates', { signal: AbortSignal.timeout(2000) });
    if (!res.ok) throw new Error(`fx ${res.status}`);
    const rates = parseRates(await res.json());
    await cache.set(rates); // refresh the fallback for next time
    return rates;
  } catch (err) {
    logger.warn('fx rates degraded, serving last-known', { err }); // observable, not silent
    return cache.getLastKnown() ?? DEFAULT_RATES; // degrade, do not fail the request
  }
}
```

Three rules:

1. **Always bound the time** — `AbortSignal.timeout(ms)`. An unbounded `fetch` inherits the vendor's worst day.
2. **Retry only idempotent reads, with a cap** — a bounded retry (2-3, with backoff) for a GET; never auto-retry a non-idempotent POST (that is the outbox's job, with a dedup key).
3. **Decide critical vs degradable up front.** Critical (payment authorize) → surface the failure to the caller, do not fake success. Degradable (rates, recommendations) → fall back to a cached/default value and log the degradation. The failure mode is a deliberate choice, never an unhandled throw.

This composes with `void-observability` (the degradation is a structured warn, never swallowed) and `void-functional` (the outcome is a value — `Rates` or the fallback — not an exception that escapes the boundary).

---

## Job safety and recovery

1. Use a stable business key and define its scope and retention. Queue admission deduplication,
   step checkpoints and effect idempotence solve distinct failure windows.
2. Distinguish queued, running, completed and failed work. An uncertain effect needs explicit
   reconciliation or a safe retry; never turn uncertainty into a completed state.
3. Use the queue's native retry semantics. Classify failures from the actual provider contract;
   a blanket rule that every 4xx is permanent or every unknown failure is safe to retry is wrong.
4. Bound attempts and elapsed time. Use backoff and jitter where supported; select the budget
   from the deadline and dependency, not a universal attempt count. Record each attempt.
5. Choose the supported final-failure destination and its retention. Assign recovery ownership
   and a safe redrive procedure; exhausted work must not disappear silently.

Conditional provider differences, with sources in `.source`:

- Inngest: event/function keys control admission; a checkpoint does not make an external
  side effect exactly once. Supply a stable key; identical payloads alone do not deduplicate.
- Cloudflare Queues: use its `ack`/`retry` contract and batch semantics. Configure a DLQ when
  failed messages must survive exhausted retries; without one those messages are deleted.
- Trigger.dev: use its documented retry/abort and failed-run recovery behavior. Do not assume
  that its failure handling is the same DLQ contract as Cloudflare's.

These are integration questions for the installed provider, not interchangeable wrappers.
The harness ships no `withJobSafety` or `withCronSafety` implementation.

## Scheduled work and concurrency

1. Authenticate a scheduled HTTP entry point through the deployment's supported mechanism.
2. Choose overlap behavior: skip, queue or allow bounded concurrency according to the work.
   A concurrency lock alone does not make completed effects idempotent.
3. Use the scheduler/queue's concurrency primitive. If the consumer uses a lease, account for
   expiry during work, renewal, crash recovery and safe ownership when releasing it.
4. Decide how missed or failed runs recover. A later cron tick is not proof of retry of the
   failed interval. Vercel Cron does not automatically retry failed invocations.
5. Observe skipped, failed and recovered runs with correlation context, per `void-observability`.

## Verification and composition

Reuse the shipped webhook contract tests and the canonical example above when unchanged.
For a new provider adapter, exercise its official verifier with local fictitious secrets and
payloads: valid signature, modified body and expired signed delivery where supported.
For a durable store, test concurrent claims, restart recovery and effect success followed by
uncertain completion on the actual storage. Memory fixtures do not prove durable acceptance.
A retained SDK example must compile against the selected version; no unshipped wrapper example.

- `void-security` owns input validation, authorization and secret handling.
- `void-functional` owns typed states and errors; `void-hexagonal-architecture` owns adapter boundaries.
- `void-migrations` owns the consumer's inbox/outbox schema rollout.
- `void-tdd` and `void-testing` own behavioral proofs; `void-code-review` checks async failure windows.
- `void-observability` owns structured lifecycle events and trace propagation without sensitive payloads.

No new core hook, queue dependency, storage backend or retry engine is introduced here.
Never skip verification, persist deduplication only in memory, retry without a bound,
or acknowledge pending work as completed. Keep outbound calls bounded and choose their
failure mode explicitly. For DB plus external effects, preserve the outbox responsibility.
