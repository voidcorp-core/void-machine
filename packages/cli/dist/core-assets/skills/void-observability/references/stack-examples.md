# Stack examples for void-observability

Facts checked against the versions named; recheck the installed version before relying on one.

## Next.js 16.5 instrumentation

- Place `instrumentation.ts` at the application root, or beside `app` inside `src`. Its
  `register` runs once per server instance.
- Branch on `process.env.NEXT_RUNTIME` before importing an SDK the current runtime cannot load;
  the OpenTelemetry NodeSDK needs Node. Cache Components adds its own runtime constraints.
- `onRequestError` reports server errors; `instrumentation-client` runs early browser setup.
- Compile against the chosen SDK's types and build for the real runtime. Then provoke one error on
  the changed path, server or browser, and check its arrival and permitted payload at the
  receiver.

## Sources

Next.js 16.5.0 docs (instrumentation file conventions). Distilled from the retired pack-nextjs
skill void-instrumentation-setup.
