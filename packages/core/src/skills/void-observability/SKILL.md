---
name: void-observability
description: Structured logs (no string interp), trace IDs end-to-end, error boundaries at async boundaries, anonymized user scope, no PII/secrets ever. Use the project logger, not console. Use for prod code.
---

# void-observability

If production cannot show what happened, the fix targets a guess.

## Logs

- Log through the project's own logger, as an object plus an event name:
  `logger.info({ userId, orderId, durationMs }, 'checkout_started')`. `@repo/core/logger` is an
  example path, not an installed asset; never add a logging dependency for it.
- Make console calls in application code a linter error (Biome `suspicious/noConsole`, ESLint
  `no-console`). Exempt only CLI output and the logger's transport, never a whole app or all tests.
  Check the rule is active and blocking; report the gap if it is not. Keep the error report when
  you replace a console call.
- Use the standard levels only: fatal, error, warn, info, debug, trace.
- Log high-cardinality context: hashed user id, tenant, active flags, correlation id, region, plan.

## Traces

Keep one trace id for the whole request, in W3C TraceContext (the OpenTelemetry default). Pass the
same id through HTTP, jobs, webhooks and queues via the message envelope (`void-async-safety`);
never mint a new one mid-request. Child loggers carry it.

## Errors

Catch at the boundary that owns the diagnosis, usually the adapter. Log the failure once, with
context, then return a typed failure or rethrow. Never swallow an error; logging alone recovers
nothing. On the client, an error boundary reports to the project's error tracker.

Initialize instrumentation once per server instance. Give each error one capturing owner so it
is not reported twice. Prove wiring by provoking an error on the changed path and checking the
payload received; a matching callback type proves nothing. Specifics:
`references/stack-examples.md`.

## Never log

Passwords, tokens, API keys, session cookies, JWTs, LLM prompts or responses (log token counts and
metadata), raw emails or phones in production. Log named fields from an explicit allowlist, never a
whole request body or database row. Scrub secrets from error messages and stacks before logging:
redaction paths match keys, not text. Redact at serialization too, for example pino
`redact: ['password', 'token', 'apiKey', 'secret', 'authorization', '*.email', '*.phone']`.

## Sentry, when the project uses it

`beforeSend` redacts secrets and PII; `setUser({ id: hash(userId) })`; `addBreadcrumb` at each
business event; fingerprint by error class and message hash. Sample traces head-based:
`tracesSampleRate` 0.1 in production and 1.0 in development; without a rate, tracing is off.

## Measure

Latency p50, p95 and p99 and error rate per endpoint; business event counts; queue depth and lag;
cost per business event (`void-llm-cost-discipline`). The project picks the tool; record a vendor
choice with `void-decide`.

Alerting policy and retention windows belong to operations and compliance, not to this skill.
