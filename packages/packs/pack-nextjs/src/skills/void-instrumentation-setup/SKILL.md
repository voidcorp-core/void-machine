---
name: void-instrumentation-setup
description: Wire Next server and browser instrumentation for the installed runtime and provider. Use native callbacks, compatible SDK imports and observed error delivery.
---

# instrumentation-setup

Use when wiring observability into a Next application. Select the installed Next version, deployment
runtime and observability provider before configuring it.

Place `instrumentation.ts` at the application root, or beside `app` inside `src` when that is the
application layout. `register` initializes each server instance; runtime-specific modules are
ordinary explicit imports. Branch on `NEXT_RUNTIME` before importing incompatible SDKs.

NodeSDK requires Node. Do not infer that all OpenTelemetry implementations have the same Edge
restrictions. Cache Components has its own runtime constraints; check the installed version. Do not
introduce a second provider or SDK without an actual destination and need.

Use Next's `Instrumentation.onRequestError` contract for server errors and `instrumentation-client`
for early browser setup when available. Choose correlation and capture ownership to avoid duplicate
reports. `void-observability` owns event content, privacy and sampling; do not copy vendor
initialization recipes here.

Compile against the chosen SDK types and build the actual application for its runtime. When wiring
changes, provoke one affected error and observe its arrival and permitted payload at the real or
locally controlled receiver. A matching callback type does not prove delivery, and one boot does not
prove one initialization across a deployment.

Reference inspected: [Next.js
16.5.0](https://github.com/vercel/next.js/blob/v16.5.0/docs/01-app/03-api-reference/03-file-conventions/instrumentation.mdx).
Recheck the installed version before using its API.
