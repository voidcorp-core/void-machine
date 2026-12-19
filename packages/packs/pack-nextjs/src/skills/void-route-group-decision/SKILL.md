---
name: void-route-group-decision
description: Choose route groups and shared layouts from navigation and ownership needs. Preserve URLs; authorize data and callable entry points independently of layout rendering.
---

# route-group-decision

Use when deciding whether routes should share a layout or an organizational group.

A `(group)` does not add a URL segment. Group by a real layout or ownership need; the directory name
does not enforce authentication, caching or a trust boundary. Do not require a fixed number of
routes.

A layout can present the signed-in shell, but it does not authorize every descendant, Server Action
or Route Handler. Check access near protected data and at callable entry points. Reuse the project's
authorization owner rather than another layout gate.

Choose one or multiple root layouts from the experience needed. Multiple roots cause a full page
load between them. Preserve the public URL contract; different groups must not define conflicting
routes. Webhook URLs can remain stable inside a group.

`next build` owns route conflicts. Verify the affected navigation when roots or groups change.
Rendering and access checks belong to their actual routes and data operations, not the group name.

`void-parallel-routes-slots` owns independent navigable regions; `void-security` owns authorization.
Use the installed Next route-group documentation for filesystem details.

Reference inspected: [Next.js
16.5.0](https://github.com/vercel/next.js/blob/v16.5.0/docs/01-app/03-api-reference/03-file-conventions/route-groups.mdx).
Recheck the installed version before using its API.
