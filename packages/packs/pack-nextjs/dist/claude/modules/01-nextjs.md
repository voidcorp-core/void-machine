# Next.js 16 App Router (`@voidcorp/pack-nextjs`)

Check the installed Next version and configuration before choosing rendering or cache APIs.
This module covers Next-specific layout and rendering. React component conventions belong to
`@voidcorp/pack-react`, Server Actions to `@voidcorp/pack-server`, and PWA to `@voidcorp/pack-pwa`.

## Routes and data

Route groups organize layouts without adding URL segments. A group name, layout or middleware
check does not authorize protected data or callable actions and handlers. Keep access checks
near their owner. `void-route-group-decision` owns grouping decisions; `void-parallel-routes-slots`
owns independent navigation and direct-load fallbacks.

Cache Components depends on configuration and uses explicit `use cache` scopes. `use no cache`
is not a cache or security control. Decide permitted sharing and freshness before invalidation;
`void-cache-component-pattern` owns these choices. Types and builds do not prove data isolation.

`void-loading-error-boundaries` owns the UI preserved during loading, failure and recovery.
Choose boundaries from the affected content and navigation, not a mandatory file tree.

## E2E artifact proof

- `next dev` is for local feedback only. It is never release proof because it compiles routes on
  demand and changes the timing being measured.
- CI and release proof build once with `next build`, then serve the deployment-equivalent artifact.
  `next start` is prescribed only for a Node-server deployment; a Vercel preview, standalone image,
  static export, or other adapter must prove its own real artifact instead of being represented by
  `next start`.
- Playwright waits for observable process readiness before application assertions. Keep build
  readiness and assertion budgets separate; do not hide compilation in a larger assertion timeout.
- Parallel workers derive unique run/worker identities for external state. Authentication storage
  is sensitive ephemeral output and is written under the test output directory, never committed.
- Preserve the no-retry rule. A failed artifact proof is evidence to diagnose, not a reason to retry
  until green.

## Instrumentation

Place the special `instrumentation.ts` at the application root, or beside `app` under `src`.
Server runtime modules need explicit compatible imports; browser setup has its own entry point.
`void-instrumentation-setup` owns Next wiring; `void-observability` owns event content and privacy.
Verify delivery when wiring changes. A typed callback alone does not prove receipt.

## Async boundaries

`void-async-safety` owns webhook verification, durable acceptance and job recovery decisions.
This pack exports `withWebhookSafety` from `/async`; the consumer supplies verification and
its durable store. No job or cron wrapper is shipped. Keep HTTP adaptation at the route edge.
