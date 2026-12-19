# Server-side conventions (`@voidcorp/pack-server`)

This pack owns environment boundaries, rate-limit policy and React/Next.js Server
Action decisions. Core skills own shared security, asynchronous execution, migrations
and testing. Use the consumer's framework and provider contracts for executable behavior.

## Trust boundaries

Apply `void-security` to external input and authorization. A public operation need not
have a session, but every protected effect needs its actual business permission.
Use `void-server-action` for transport, repeated form fields, exposable results,
navigation and cache invalidation; it does not ship an action wrapper.

Use `void-env-validation` for public/required/optional configuration, separate import
graphs and actual validation timing. The `no-process-env-in-app` hook remains a lexical
guard with limited scope; it cannot prove the runtime or bundle boundary.

Use `void-rate-limit-strategy` for identity and proxy trust, action budget, bursts,
combined limits and provider failure behavior. Keep the existing limiter; no universal
threshold or mandatory backend follows from this pack.

## Webhook handlers

Use `void-async-safety` for provider verification, atomic claims, completion and HTTP outcomes.
Its canonical example uses the optional Next pack's tested `withWebhookSafety` contract.
The consumer supplies the provider verifier and durable store; schema validation alone is
not a complete trust boundary. Keep routes at the framework edge and effects in the service.

## Background jobs

Use `void-async-safety` to choose inline work, a durable job or scheduled execution from
actual deadlines and completion ownership. Reuse the selected queue/scheduler's retry,
concurrency and final-failure controls. A response after durable acceptance differs from
completed processing; a detached Promise provides neither guarantee.

## Drizzle migrations safety

Use `void-migrations` for compatible rollout, bounded backfills, lock analysis and the
installed ORM/Kit/migrator contract. Verify transaction scope before concurrent indexes.
Apply reviewed changes to dev/local before tests; production stays with the approved
human-gated deployment pipeline.

## Server Actions vs route handlers

| Use case | Layer |
|---|---|
| UI mutation triggered by a button/form | Server Action (`src/actions/` or route-local equivalent) |
| External system POSTs (webhook) | Route handler (`api/webhooks/`) — see `void-async-safety` |
| Public read-only API | Route handler (`api/`) |
| Internal cron / queue job | Scheduler/queue adapter; authenticate HTTP triggers — see `void-async-safety` |

## E2E authentication and security proof

- Scenarios that do not test authentication acquire their session through a server/API fixture
  boundary. Keep the authentication UI path for the scenario whose behavior is authentication.
- Functional E2E does not disable rate limiting. Prove the production-default threshold and the
  denial response (`429`) in an independent test lane; fixture setup through `auth.api` is valid
  preparation but is not evidence for the client-facing rate-limit contract.
- A test-only security override is a typed, bounded profile. Malformed or out-of-range values fall
  back to safe production defaults; a production deployment manifest must reject the hermetic test
  adapter.
- Accounts and mutable state are unique to the run and worker. Register idempotent, bounded cleanup
  for every resource, including partial setup and interrupted runs. Never commit or attach browser
  storage state or credentials.

## Composition (informational)

- `harness-react` — components call Server Actions, not the DB.
- `harness-nextjs` — framework routing, action transport and webhook adapter contract.
- `void-async-safety` — execution choice, durable acceptance, idempotency and recovery.
- `void-security` — Zod at ingress, no PII in returned errors.
- `void-observability` — structured diagnostics and safe trace context.
