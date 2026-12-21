# Stack examples for void-ui-architecture

Facts checked against the versions named; recheck the installed version before relying on one.

## React Server Components (Next.js 16.5 App Router)

- `'use client'` marks a module and its imports as client code, except functions from a
  `'use server'` module, which the client calls by reference. Client Components are prerendered to
  HTML too, except one loaded through `dynamic()` with `ssr: false`. Import `server-only` in a
  server module so the build rejects a client import of it.
- Cache Components and the previous caching model have different contracts; never mix their
  options. With Cache Components, or the older `experimental.useCache` flag, cache explicitly with
  `use cache`; with neither, Next.js 16.5 rejects the directive. Keep request-dependent work outside shared cached scopes, behind a
  Suspense boundary. `use no cache` is not a cache or security control.
- Use the installed `cacheLife`, `cacheTag`, `revalidateTag`, `updateTag` and `revalidatePath`. A
  route pattern and a literal URL invalidate different scopes.
- `loading.tsx` is a Suspense fallback beneath its layout. `error.tsx` catches descendant render
  failures, not its own segment's layout or template, nor event handlers. `global-error.tsx`
  replaces the root and renders its own html and body. Error boundaries are Client Components.
- Since 16.3, `retry` fetches again and renders; `reset` clears the boundary without that data
  guarantee. Narrow a thrown value before treating it as an `Error`. `digest` correlates server
  logs; it is not a provider event id.
- `not-found.tsx` renders missing-resource UI; after streaming begins the response may stay 200.
- `searchParams` follows the framework contract, not a synchronous React prop.

## React Hook Form with a Zod resolver

- Submit through `handleSubmit`; it does not swallow errors thrown by the submission callback.
- Use the resolver's input and output types; `z.infer` describes the output only.
- Focus on error needs a registered, usable ref; custom controls must forward it.
- A `root` error is not a focusable field. `isSubmitting` shows pending work only.

## Expo Router

- Since SDK 53 the authentication guide uses protected routes; earlier SDKs use redirects.
- Expo CLI generates typed routes; check the compiler actually consumes them before claiming
  coverage, and never replace them with a hand-written path union. Types do not validate incoming
  values or access.
- Routing works in Expo Go; a development build is needed only for missing native capabilities.
- A file route alone does not set up Universal Links or App Links; verify platform link
  configuration and the real incoming journey.

## Sources

Next.js 16.5.0 docs (caching, error and instrumentation file conventions); Expo Router docs
(authentication, protected routes, typed routes); React Hook Form docs.
