---
name: void-env-validation
description: Choose public, required and optional environment variables; separate server/client imports and verify when validation actually runs. Use when changing runtime configuration.
---

# env-validation

Keep environment policy in the project's validated configuration module, such as
`@repo/core/env`. This skill owns exposure, import boundaries and validation timing.
`void-security` owns secret handling, runtime injection and provisioning permissions.

## Decide the configuration contract

1. Classify each variable as server-only or deliberately public. A public prefix
   is an exposure decision, never a way to make a secret available to a component.
2. Mark required values from the operation's real needs. Optional values need a
   defined absence path; defaults must express valid behavior, not hide missing secrets.
3. Use the existing Zod schema and document names, constraints and required status
   in the project's secret-free configuration documentation. Do not copy secret values.
4. Identify when configuration must be available: build, process initialization or
   request handling. Validate before the first dependent operation at that boundary.
   Parsing at module import proves startup failure only if startup executes that import.

## Keep server and client imports separate

Expose distinct server and client modules. Keep server exports outside the client
import graph, including shared barrels. In Next.js, mark the server module with
`server-only` and verify the actual framework build rejects an invalid client import.
A `typeof window` branch or a cast does not establish a bundle boundary.

Next.js statically incorporates direct `process.env.NEXT_PUBLIC_*` accesses during
build. Those browser values stay fixed when the same build is promoted elsewhere;
dynamic property lookups are not equivalent. Validate the public values used by that
build and expose only those values through the client module.

For Node or Edge, check the selected deployment's injection and runtime capabilities.
Next Edge supports environment access; it is not restricted to public variables.
Use a runtime-specific server module when capabilities differ, not a public module
as a substitute for missing server configuration.

## Verify the claimed boundary

Use the consumer's schema checks for valid minimum configuration, missing required
values and supported optional absence. Exercise its actual initialization path before
claiming failure at startup. For import isolation, use its framework build without
test aliases; schema checks and TypeScript alone do not prove bundle separation.
Keep diagnostics secret-free. State which consumer checks were actually executed.

The existing `no-process-env-in-app` hook catches some direct reads outside the env
module. Its lexical scope and native activation must be checked; it proves neither
complete coverage nor correct runtime validation. Keep business code on validated
exports under `void-security`.

## Composition

- `void-security`: secrets, manager injection and scoped credential operations.
- `void-testing`: schema behavior and separate proof at the real framework boundary.
- `void-server-action`: actions import the server configuration through that boundary.
