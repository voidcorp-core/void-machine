---
name: void-server-action
description: "Design a React/Next.js Server Action boundary: untrusted input, business authorization, repeated form fields, framework serialization, exposed results, navigation and invalidation."
---

# server-action

Use for a React Server Function exposed through the framework, including Next.js
Server Actions. Browser-callable arguments are untrusted even when the caller uses
TypeScript. An ordinary internal service is not an action; use its existing contract.

Keep actions at the application edge (`apps/<app>/src/actions/` or the framework's
route-local equivalent). Shared packages own reusable services, not action entrypoints.
Do not create a `defineAction` wrapper just because several functions look alike.

## Decide the boundary

1. Identify the effect and required business permission. Public actions are possible;
   a universal session requirement is incorrect. For private work, authenticate with
   the adopted provider and authorize the actual resource and tenant on the server.
   A supplied user ID, hidden form field or bound argument does not prove permission.
2. Parse external input through the existing schema before using it. Type annotations
   are not validation. Choose how unknown fields are handled: Zod objects strip them
   by default; rejection requires an explicit strict schema policy.
3. Choose the supported transport shape: object arguments or `FormData`. Read repeated
   fields with `getAll` and validate an array. `Object.fromEntries` collapses repeated
   keys; use it only where the single-value contract holds. Account for framework
   metadata when choosing the form fields to validate.
4. Apply the action's limit under `void-rate-limit-strategy` before protected expensive
   work. Use the existing service and architectural boundaries for the effect, with
   `void-security` owning ingress, authorization, credentials and safe error detail.

Next.js 16 `cookies()` and `headers()` are asynchronous. Await them where used and
follow the real authentication SDK signature; do not invent a universal `getSession`.

## Return only what the client may see

Choose the result from client needs and permitted disclosure. Map expected failures
to the project's typed result convention (`void-functional`) and public API contract
(`void-api-and-interface-design`), without exposing raw domain records or private errors.
Keep unexpected failures with the framework's error handling and `void-observability`.

Check the installed React/framework serialization contract for arguments and results.
React supports `Date` and `BigInt`; the Server Function protocol is not JSON.
Do not replace framework verification with `JSON.stringify` or arbitrary JSON-only DTO
restrictions. Serialization support does not itself authorize disclosure of a value.

## Complete navigation and cache effects

Choose invalidation from the data actually changed and the consumer's cache strategy.
Use the framework API supported by the installed version. A broad path invalidation
needs an actual broad effect; navigation does not replace cache invalidation.

In Next.js, `redirect()` throws to complete navigation. Keep it outside a catch that
would turn it into an application failure. Decide whether the successful action returns
data or navigates, and make the client behavior match that choice.

## Verify the consumer boundary

Under `void-testing`, cover invalid input, missing permission, another tenant's resource,
applicable limit denial and success. Refused requests must not perform the effect.
Cover public access when intended, repeated fields when present, and the selected
result/navigation/invalidation behavior. Existing service tests own domain rules.

Use the actual framework build and, when needed, a real browser/action exchange to
prove transport behavior. A mock handler or JSON round trip does not prove React's
protocol. State checks not executed; do not construct a fictitious app to certify prose.

## Composition

- `void-security`: trust boundary and business authorization.
- `void-async-safety`: idempotence when action effects can be repeated.
- `void-hexagonal-architecture`: services and external adapters behind the action.
- `void-testing`: faithful tests and real boundary evidence.
