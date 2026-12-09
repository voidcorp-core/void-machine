---
skill: background-job-pattern
pack: harness-server
status: shipped
strategy: distill
target_loc: 300
audit_date: 2026-06-01
---

# Audit: harness-server:background-job-pattern

**Need.** "Background job" is ambiguous — event-driven vs cron vs one-shot use different tools (Inngest vs Vercel Cron vs custom). Devs default to fire-and-forget Promises which silently die on serverless. This skill ships the type taxonomy + per-type wrapper pattern.

**Wins.** Decision table (job type by trigger). Concrete Inngest pattern + concrete Vercel Cron pattern. Cron secret + concurrency lock callouts. Anti-patterns include the fire-and-forget Promise trap.

**Loses to.** Inline work < 200ms (no queue overhead). Work that needs per-request context (cookies). One-off scripts (runbook, not a job).

**Composes with.** `harness:async-safety` (doctrine: retry/idempotency/dead-letter). `harness-server:server-action` (actions emit events). `harness-server:webhook-handler-pattern` (webhooks emit events too). `harness-server:env-validation` (CRON_SECRET, queue API keys). `harness:observability` (trace links action → event → job).

**Why not in core.** Specific to server-side runtimes (Node/Edge serverless). Queue tooling (Inngest, Trigger, Cloudflare Queues) is server-pack territory.

## 2026-12-09 — P3.6b retirement into core async-safety

Current disposition: removed from pack-server; `void-async-safety` owns its work.
The original audit above remains historical, not a claim about the current shipped product.
Its native taxonomy remains useful; universal latency thresholds, SDK recipes, fictional locks
and interchangeable DLQ claims are removed.

Estimated overlap: 65–80% by responsibility groups. No invocation/non-usage argument.
The bare and prefixed historical names now resolve directly to `void-async-safety`.
The existing receipt-based retirement protects content/mode edits, neighbors and checkpoints
with pack-server active on Claude and Codex, including repeated installation.

See the [owner audit](void-async-safety.md#2026-12-09--p36b-jobs-and-webhook-consolidation)
and its `.source` for retained provenance, provider references, preserved webhook proofs and limits.
