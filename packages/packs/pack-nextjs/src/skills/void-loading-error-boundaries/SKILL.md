---
name: void-loading-error-boundaries
description: Place Next loading, error and missing-resource boundaries around independently changing content. Preserve useful UI and verify recovery with the installed version.
---

# loading-error-boundaries

Use when choosing the loading, failure and missing-resource experience of an App Router route.

Place boundaries around the content that can fail or wait independently. Preserve useful surrounding
UI. Choose the skeleton and recovery action from the actual content; not every request needs another
boundary file.

`loading.tsx` supplies a Suspense fallback beneath its layout. `error.tsx` catches descendant
rendering failures, not its own segment's layout/template or every event-handler failure.
`global-error.tsx` replaces the root and supplies its own html/body. Error boundaries are Client
Components.

Handle expected failures as values and event-handler failures at their owner. Keep server details
out of user messages. Correlate with the observability owner instead of capturing the same error
indiscriminately in every boundary.

Use the installed Next recovery API. In 16.3 and later, `retry` re-fetches and re-renders; `reset`
clears boundary state without the same data guarantee. Narrow a thrown value before treating it as
Error. `digest` supports server-log correlation; it is not a provider event ID.

`not-found.tsx` renders missing-resource UI. After streaming begins, the response may retain HTTP
200; verify status, UI and indexing behavior separately when this matters.

For changed behavior, exercise the actual route with controlled pending, rejected and missing data,
then recover. Check which shell remains, the message and focus. `void-accessibility` owns accessible
interaction; `void-observability` owns error reporting. Do not maintain a second skeleton, Sentry or
API recipe.

Reference inspected: [Next.js
16.5.0](https://github.com/vercel/next.js/blob/v16.5.0/docs/01-app/03-api-reference/03-file-conventions/error.mdx).
Recheck the installed version before using its API.
