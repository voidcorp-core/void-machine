# Stack examples for void-security

Facts checked against the versions named; recheck the installed version before relying on one.

## Server actions (React Server Functions, Next.js 16.5)

- Browser-callable arguments are untrusted even with TypeScript. Keep actions at the application
  edge, such as `apps/<app>/src/actions/`; shared packages own services, not action entry points.
- Zod objects strip unknown keys by default. To reject them, use `z.strictObject()` in Zod 4;
  `.strict()` is the deprecated Zod 3 form and Zod Mini lacks it.
- `formData.getAll(name)` keeps repeated fields; `Object.fromEntries(formData)` keeps one.
  Account for framework metadata fields when choosing what to validate.
- `cookies()` and `headers()` are asynchronous in Next.js 16; await them and follow the real
  authentication SDK signature.
- The Server Function protocol is not JSON: React serializes `Date` and `BigInt`. Verify with the
  real build and a browser exchange; a mock handler or a JSON round trip proves nothing.
- `redirect()` throws to complete navigation; keep it outside a `catch` that would turn it into a
  failure. Navigation does not replace cache invalidation.

## Configuration (Next.js)

- Import `server-only` in the server configuration module; the build then rejects a client import.
- Direct `process.env.NEXT_PUBLIC_*` reads are inlined at build; a dynamic property lookup is not.
  The inlined values stay fixed when the build is promoted.
- The Edge runtime can read environment variables; it is not limited to public ones. Use a
  runtime-specific server module when capabilities differ.
- The `no-process-env-in-app` hook catches some direct reads outside the configuration module.
  Its lexical scope proves neither full coverage nor correct runtime validation.

## Rate limits (Upstash Ratelimit)

- The sliding window is approximate: it estimates the previous window and allows some burst.
- On timeout it can return `success: true` with a `reason`; inspect the installed SDK before using
  `success` as the decision.
- Upstash is an example, not a requirement; use the limiter the project already adopted.

## Sources

Next.js 16.5.0 docs (Server Actions, environment variables, `server-only`); React Server
Functions reference; Upstash Ratelimit docs. Distilled from the retired pack-server skills.
