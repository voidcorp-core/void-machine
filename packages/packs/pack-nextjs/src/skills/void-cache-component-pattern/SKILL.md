---
name: void-cache-component-pattern
description: Choose explicit cache scopes and invalidation for the installed Next.js version. Check freshness and authorization separately; use real route evidence when behavior changes.
---

# cache-component-pattern

Use when choosing caching or invalidation in a Next.js App Router application. Read the installed
Next version and current configuration first.

Cache Components and the previous caching model have different contracts. Do not mix their options.
With Cache Components, cache explicitly with `use cache`; keep request-dependent work outside shared
cached scopes and behind the appropriate Suspense boundary. `use no cache` is not a cache or
security control.

Decide the permitted staleness and sharing scope before choosing cache keys or invalidation. Read
request identity outside a shared cache, authorize access near the data, and pass the necessary
authorized values explicitly. A URL or a route group does not prove authorization.

Use the installed version's `cacheLife`, `cacheTag`, `revalidateTag`, `updateTag` and
`revalidatePath` contracts. A route pattern and a literal URL have different scopes. Pick
stale-while-revalidate or immediate freshness from the mutation's actual requirement.

Types and `next build` check supported configuration and compilation. They do not prove freshness or
isolation. When caching changes, exercise the affected real route with distinct identities and
controlled data; reuse unaffected evidence. Do not infer cache behavior from one log or development
refresh.

`void-security` owns authorization; `void-loading-error-boundaries` owns streamed fallbacks. Use the
official caching and revalidation documentation for the installed version instead of a copied
application recipe.

Reference inspected: [Next.js
16.5.0](https://github.com/vercel/next.js/blob/v16.5.0/docs/01-app/01-getting-started/08-caching.mdx).
Recheck the installed version before using its API.
