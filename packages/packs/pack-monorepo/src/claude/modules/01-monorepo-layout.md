# Monorepo boundaries (`@voidcorp/pack-monorepo`)

Use the project's workspace manifests, public exports and architecture decisions.
This pack does not prescribe a directory topology, a fixed service file count or
Turbo adoption. A TypeScript alias does not grant access to a private dependency.

- `void-package-extraction` owns the judgment to create, extend or fold back a
  package: responsibility, current consumers, public contract and boundary cost.
- `void-dependency-direction` owns workspace imports and the limits of available
  checks. The pack installs no consumer linter or dependency graph configuration.
- `void-hexagonal-architecture` and `void-domain-driven-design` own domain ports,
  adapter composition and language. `void-functional` owns pure logic and errors.
- `void-tdd` and `void-testing` own behavioral verification; project configuration
  supplies paths and commands. `void-observability` and `void-security` own logging
  and environment boundaries.
- `void-turbo-pipeline-tuning` applies only to an existing Turbo task graph.
  Package manifests and their consumers determine source or compiled exports.

Use the project's naming and framework conventions. Server Actions remain at the
application edge under the applicable server or framework pack.

`void-async-safety` owns jobs, webhooks and outbox responsibility. This pack supplies shared
result types, not an outbox schema, dispatcher or durable store; those belong to the consumer.
