---
name: void-observability
description: Structured logs (no string interp), trace IDs end-to-end, error boundaries at async boundaries, anonymized user scope, no PII/secrets ever. Use @repo/core/logger not console.log. Use for prod code.
---

# void-observability

If production cannot show what happened, the fix targets a guess. Attribution: `.source`.

## Logs

- Log through the project's own logger, as an object plus an event name:
  `logger.info({ userId, orderId, durationMs }, 'checkout_started')`. `@repo/core/logger` is an
  example path, not an installed asset; never add a logging dependency for it.
- Make console calls in application code a linter error (Biome `suspicious/noConsole`, ESLint
  `no-console`). Exempt only CLI output and the logger's transport, never a whole app or all tests.
  Check the rule is active and blocking; report the gap if it is not.
- Use the standard levels only: fatal, error, warn, info, debug, trace.
- Log high-cardinality context: hashed user id, tenant, active flags, correlation id, region, plan.

## Traces

Propagate one trace id end to end in W3C TraceContext (the OpenTelemetry default), through HTTP,
jobs, webhooks and queues via the message envelope (`void-async-safety`). Child loggers carry it.

## Errors

Catch at the boundary that owns the diagnosis, usually the adapter: log once with context, then
return a typed failure or rethrow. Never swallow an error; logging alone recovers nothing. On the
client, an error boundary reports to the project's error tracker.

## Never log

Passwords, tokens, API keys, session cookies, JWTs, full request bodies, full database rows, LLM
prompts or responses (log token counts and metadata), raw emails or phones in production. Redact at
serialization too, for example pino
`redact: ['password', 'token', 'apiKey', 'secret', 'authorization', '*.email', '*.phone']`, and
`beforeSend` redaction with a hashed `setUser` id when Sentry is used.

## Measure

Latency p50, p95 and p99 and error rate per endpoint; business event counts; queue depth and lag;
cost per business event (`void-llm-cost-discipline`). The project picks the tool; record a vendor
choice with `void-decide`.

Alerting policy and retention windows belong to operations and compliance, not to this skill.
