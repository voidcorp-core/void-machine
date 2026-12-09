---
skill: webhook-handler-pattern
pack: harness-server
status: shipped
strategy: distill
target_loc: 300
audit_date: 2026-06-01
---

# Audit: harness-server:webhook-handler-pattern

**Need.** Webhooks are untrusted POSTs from external systems. Every wrong handler is a security/correctness/observability hole. Per-source patterns (Stripe, Resend, GitHub) differ on signature header, idempotency key, retry semantics — devs reinvent each one badly. This skill ships the canonical per-source patterns.

**Wins.** 5 non-negotiable layers (signature, idempotency, Zod, service call, ack). Per-source notes for Stripe/Resend/GitHub/custom. Inbox table SQL. Response code table (200 vs 401 vs 4xx vs 5xx).

**Loses to.** Outbound webhooks (calling external systems). One-shot integrations (use a script, not a webhook handler).

**Composes with.** `harness:async-safety` (doctrine). `harness-server:server-action` (both cross trust boundary). `harness-server:drizzle-migration-safe` (inbox table migration). `harness-server:env-validation` (webhook secrets). `harness:observability` (trace context). `harness:security-guidance` (Zod re-validation).

**Why not in core.** Webhook handling is a server concern with very specific per-source patterns. Stack-agnostic doctrine lives in `harness:async-safety`.

## 2026-10-30 coherence correction

Compose the existing tested wrapper rather than duplicate its verify/claim/handle/mark
sequence. Provider verification owns authenticated delivery freshness; the wrapper
owns ordering and typed failure propagation. Pending receipt is not completion and
failed completion persistence must not return success. No provider crypto implementation
or universal event-age/TTL policy is introduced. See the correction audit for RED/GREEN
and the explicit limits of the in-memory store and verifier test doubles.

## 2026-12-09 — P3.6b retirement into core async-safety

Current disposition: removed from pack-server; `void-async-safety` owns its work.
The original audit above remains historical, not a claim about the current shipped product.
Provider distinctions remain conditional. Received, in-progress, completed and durably accepted
work stay distinct; a seen key and Zod validation alone never justify successful acknowledgment.

Estimated overlap: 65–80% by responsibility groups. No invocation/non-usage argument.
The bare and prefixed historical names now resolve directly to `void-async-safety`.
The existing receipt-based retirement protects content/mode edits, neighbors and checkpoints
with pack-server active on Claude and Codex, including repeated installation.

See the [owner audit](void-async-safety.md#2026-12-09--p36b-jobs-and-webhook-consolidation)
and its `.source` for retained provenance, provider references, preserved webhook proofs and limits.
