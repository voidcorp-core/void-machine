---
name: void-rate-limit-strategy
description: Choose rate-limit identity, action scope, budget, burst, combined limits and provider failure policy. Use for actions, routes or webhooks with the project's existing limiter.
---

# rate-limit-strategy

Use the project's existing limiter and its installed provider contract. This skill
owns policy choices; it does not install a backend or implement counters, lockout
machinery or proxy parsing. `void-security` owns the boundary's security requirements.

## Choose what the limit protects

1. Name the action and constrained resource: request capacity, expensive work,
   provider quota or product budget. Size the window and budget from legitimate
   traffic and acceptable cost; there is no universal read/write/auth threshold.
2. Identify the principal: authenticated user, tenant, API credential or another
   verified identity. Include the action scope so unrelated work does not silently
   consume the same budget. Decide deliberately which budgets are shared.
3. For IP limits, use the deployment's trusted proxy contract and existing framework
   support. An arbitrary first `X-Forwarded-For` value is not a trusted identity.
   Define the missing/untrusted-address outcome; do not invent an IP parser.
   Shared NATs and rotating addresses limit what an IP quota can prove.
4. Decide acceptable bursts and sustained throughput. Select an algorithm supported
   by the adopted limiter from its actual semantics, not a universal app-wide default.
5. For combined limits, name the admission rule. If all limits must allow a request,
   refuse when any denies it. Verify the provider's counting behavior when one denies;
   independent limiter calls do not imply one atomic reservation across budgets.

Keep authentication-provider protections with that provider. A customer-facing error
must not disclose whether an account exists or which credential was valid.
For webhooks, account for the provider's delivery/retry contract and shared traffic;
a single source quota can penalize every tenant receiving that source's events.
`void-async-safety` owns acceptance and recovery semantics.

## Choose failure behavior explicitly

Treat quota denial, provider failure and provider timeout as distinct outcomes.
Decide whether each unavailable-provider case allows work, rejects it or uses an
existing bounded fallback. Base that decision on the action's cost and availability
needs; do not silently infer it from a successful-looking SDK response.

For an adopted Upstash limiter, its documented sliding window is approximate.
It estimates the previous window's contribution; it does not guarantee no burst.
Its timeout can return permission to proceed, distinguished by `reason`. Inspect the
installed SDK's timeout and response semantics before using `success` as the decision.
Do not treat this documentation example as a requirement to adopt Upstash.

Expose a stable denial/retry outcome through the transport's contract. HTTP routes
can use 429 and applicable retry metadata; action results follow their client contract.
Use `void-observability` for rejection and outage signals without sensitive identities.

## Verify the local policy and its limits

Use `void-testing` at the consumer boundary: allowed then denied, distinct principals,
combined-limit denial, and the chosen timeout/failure outcomes. Verify denied work
has no protected effect. Faithful SDK doubles can prove this local decision code;
they do not prove distributed atomicity or the backend algorithm.

A real backend check requires the adopted provider and an authorized environment.
State when it was not run. Do not replace it with a new in-memory limiter and call
that proof of the distributed contract.

## Composition

- `void-security`: trust, authorization and safe errors.
- `void-api-and-interface-design`: response and retry contracts.
- `void-async-safety`: provider delivery, durable acceptance and retries.
- `void-llm-cost-discipline`: measured usage and model/provider budgets.
