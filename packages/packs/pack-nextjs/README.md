# `@voidcorp/pack-nextjs`

Next.js 16 conventions for the [void-machine](https://github.com/voidcorp-core/void-machine). Marketplace plugin name: `harness-nextjs`.

## Two delivery channels

This pack ships through two channels, and it matters which artifact carries what:

- **npm package `@voidcorp/pack-nextjs`** — runtime code you `import`. The
  published tarball contains `dist/` (the async wrappers) and `claude/modules/`
  (CLAUDE.md / AGENTS.md fragments). It does NOT contain skills or hooks.
- **Marketplace plugin `harness-nextjs`** — the Claude Code / Codex plugin. Skills
  (`skills/`), hooks (`hooks/`) and the plugin manifest (`.claude-plugin/`) are
  delivered here, via the GitHub marketplace, not via npm.

## What this pack provides

### Async safety wrappers (`@voidcorp/pack-nextjs/async`) — npm

Composes with the `void-async-safety` skill — the canonical verify, dedup, handle, mark pattern.

- **`withWebhookSafety`** — wrap a webhook handler with signature verification, idempotency-key dedup, structured outcome. Order enforced by the wrapper; business handler stays pure.
Jobs and cron use the consumer's selected provider. `void-async-safety` owns execution,
retry and concurrency decisions; this pack ships no job or cron wrapper.

### UI primitives — not shipped

This pack exports no UI subpath. The shadcn/Radix-based `@repo/ui` components, the `Tappable` helper and the palette tokens that `void-accessibility` and `void-frontend-design` describe are project-owned.

### CLAUDE.md / Codex modules (`@voidcorp/pack-nextjs/claude/modules`) — npm

CLAUDE.md / AGENTS.md fragments for Next 16 / RSC / Server Actions / Cache Components conventions. The CLI wires these into the consumer's CLAUDE.md / AGENTS.md.

### Skills and hooks — marketplace plugin only

Pack-specific skills (extending core skills with Next.js context) ship with the `harness-nextjs` plugin from the marketplace. This pack ships no hook. They are not in the npm tarball.

## Install

```bash
# Via the void-machine CLI (accepts pack-nextjs, harness-nextjs, or nextjs)
npx voidmachine init --pack pack-monorepo --pack pack-nextjs
```

The CLI enables both plugins and wires their Claude / Codex modules into the consumer's CLAUDE.md / AGENTS.md.

## Direct consumer usage

```typescript
// apps/web/src/app/api/webhooks/stripe/route.ts
import { withWebhookSafety } from '@voidcorp/pack-nextjs/async';

const stripeWebhookHandler = withWebhookSafety({
  verify: async (req) => verifyStripeSignature(req, env.STRIPE_WEBHOOK_SECRET),
  dedupKey: (event) => event.id,
  store: stripeIdempotencyStore,
  handler: async (event) => processStripeEvent(deps, event),
});

export async function POST(req: Request) {
  const outcome = await stripeWebhookHandler(req);
  return Response.json(outcome.body, { status: outcome.status });
}
```

## Peer dependency

`@voidcorp/pack-monorepo` (uses `Result<T, E>` + `Option<T>` + shared TS config).

## Status

`withWebhookSafety` is shipped. The consumer owns its verifier, durable store and job/cron
integration. No additional runtime implementation is implied by the guidance.

## License

MIT.
