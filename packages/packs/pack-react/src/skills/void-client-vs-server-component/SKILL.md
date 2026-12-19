---
name: void-client-vs-server-component
description: Choose import boundaries in a React framework that supports Server Components. Distinguish client dependencies, server-produced children and HTML prerendering; verify with the framework build.
---

# client-vs-server-component

Use for a project with an actual RSC framework. A React version alone does not provide RSC support.
Read the installed framework's contract; a client-rendered app has no server-default module rule.

## Choose the boundary

1. Keep server data access and confidential dependencies in server-owned modules, behind the project's services.
   Revalidate inputs and authorization there through `void-security`.
2. Put browser APIs, event handlers, state and effects in a client boundary where their interaction belongs.
   Keep that boundary narrow enough to avoid importing unrelated server work, without fragmenting coherent UI.
3. Follow the **import graph**. `'use client'` makes that module and its transitive dependencies client code.
   An imported module without the directive is not thereby a Server Component.
4. A Server Component can render a Client Component. It can pass server-produced JSX as children or props.
   That JSX does not become a client import; the client cannot rerun the Server Component locally.
   A new server result needs the framework's navigation or server interaction; local filtering needs client data.
5. Cross the boundary with values React and the framework support. Keep secrets and server-only modules out.
   Use the framework's server-only guard and build to check direct and indirect imports.

## Rendering and cost

Client Components can contribute prerendered HTML and then hydrate. RSC and SSR are different mechanisms.
A client layout changes its imported dependencies; it does not prove that every passed child loses server rendering.
Do not choose boundaries from a universal server percentage or JavaScript-size threshold.
When performance is affected, inspect the route's actual dependency graph, transferred code and interaction cost.

The `no-db-in-components` hook checks selected import text and paths. It cannot prove the transitive RSC boundary.
The React module's pure-UI convention governs the project's component layer; it is not a React limitation.

## Verify the affected contract

1. Use the actual framework build for server/client imports, including a direct or indirect server-only import failure when that boundary changes.
2. Inspect initial HTML and the hydrated interaction when claiming rendering behavior.
3. Exercise navigation and the intended result when a client interaction refreshes server-produced content.
   Check orientation and focus through the actual router; do not install a universal focus-to-heading effect.

These are consumer checks, not guarantees supplied by this skill or by TypeScript alone.

## Composition

- `void-state-architecture` owns state authority and lifetime; optimism does not require an offline queue.
- `void-form-pattern` owns form interaction. Use `void-server-action` only with a compatible framework and chosen server endpoint.
- `void-cache-component-pattern` owns Next-specific cache decisions when that pack applies; RSC alone does not enable caching.
- `void-accessibility` owns names, keyboard, focus and rendered accessibility evidence.
