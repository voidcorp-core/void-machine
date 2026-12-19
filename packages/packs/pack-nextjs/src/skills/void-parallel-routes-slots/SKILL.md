---
name: void-parallel-routes-slots
description: Choose parallel slots and interception for independent route state or linkable overlays. Verify unmatched-slot fallbacks, direct loads, refresh and history navigation.
---

# parallel-routes-slots

Use when independent regions need route state, or an overlay must also have a direct URL. Prefer
ordinary components when the regions do not navigate independently.

Named `@slots` are layout props, not URL segments. Soft navigation can preserve another slot's
active state. A direct load cannot recover that state: provide `default.tsx` for an unmatched slot,
including implicit `children` where needed. A slot's `page.tsx` is not that fallback.

Use interception with a parallel slot when an in-app modal should become a full page on direct
navigation. Count route segments, not folders, for interception markers. Keep the direct route and a
way to clear the modal state.

A conditional layout does not authorize a hidden slot. Authorize its data access. Slots do not
automatically provide separate cache or security scopes.

Check the affected route through Link navigation, direct URL, refresh, back and forward. Verify
matched and unmatched slots and the modal's close behavior. Types or a build alone do not prove
these transitions.

`void-loading-error-boundaries` owns local loading/error states; `void-accessibility` owns focus
behavior. Use installed Next examples instead of a second copied route tree.

Reference inspected: [Next.js
16.5.0](https://github.com/vercel/next.js/blob/v16.5.0/docs/01-app/03-api-reference/03-file-conventions/parallel-routes.mdx).
Recheck the installed version before using its API.
