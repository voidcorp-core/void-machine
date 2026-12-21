---
name: void-architecture
description: Design code structure and public contracts. Deep modules and real seams, dependency direction, bounded contexts, always-valid aggregates, minimal versioned interfaces, typed error contracts. Use when placing code or shaping an API.
---

# Architecture

The domain decides, adapters translate at the edge, and a public contract is a promise.
This skill decides where code lives, what the domain words mean and what a module promises.

## Modules and seams

- A module is anything with an interface and an implementation. Its interface is everything a
  caller must know: types, invariants, ordering, error modes, configuration and performance.
- Prefer deep modules: much behaviour behind a small interface. Deletion test: if deleting a
  module spreads its complexity across callers, it earns its place; if the complexity vanishes,
  it was a pass-through.
- A seam is real when two adapters fill it; a production and a test adapter count. One adapter is
  indirection. A dependency with a local stand-in, such as an in-process database or an in-memory
  file system, needs no port: test with the stand-in.
- The interface is the test surface. A test that must reach past it means the module has the
  wrong shape.

## Placement and direction

- Domain: entities, value objects, rules and the port interfaces it owns. No I/O.
- Use-case: one function per user goal. It takes `deps` (ports) and validated input and returns
  a `Result`. It does no I/O, clock or logging of its own: effects pass through injected ports,
  so it is not pure. Keep decisions in pure domain functions it calls.
- Adapter: translates between a port and one technology. No business decision and no
  coordination of several ports. Validate untrusted input at adapter ingress.
- Infrastructure: client instances and their configuration. It never imports the domain.
- The domain imports nothing outward. Use-cases import the domain. Adapters import ports and
  infrastructure, and a use-case only when they drive it.
- Inject dependencies as a function parameter, composed at the framework boundary. Wrap a
  cross-cutting concern, such as a transaction or a trace, around the use-case at the call site.
- Split a use-case with more than five dependencies or a feature-flag branch. Split a port that
  serves several capabilities.

## Domain model

- A bounded context is one language in one module or package. Inside it, a term has one meaning.
  Another context keeps its own type and an adapter translates at the boundary; never import
  another context's types.
- Use the stakeholders' words and check new terms against the project glossary. An unclear term
  is an unclear domain: resolve it before naming code.
- An aggregate is a consistency boundary. Keep it small, reference other aggregates by id, and
  load and save it through its root. It is always valid: a smart constructor, no public setter,
  and every change a method that returns a `Result`.
- Model a workflow whose data differs per state as a discriminated union with typed transitions.
  Use a class for an aggregate with many invariants and behaviour.
- A value object is immutable and equal by its attributes. Brand a primitive when it prevents a
  real mix-up or carries an invariant: ids of different entities, a validated email, money with
  its currency.
- A repository is a port per aggregate with specific methods. Offer no delete for an aggregate
  that is never deleted.
- A domain service exists only for an operation across aggregates; single-aggregate behaviour is
  a method. Aggregates collect typed domain events; the use-case dispatches them through a port
  after the transaction.

## Public contracts

- Write the contract before the implementation: operations, input type, output type, error set
  and guarantees such as idempotency, ordering and pagination. Review it on its own.
- Export only what a current consumer needs. Adding later is safe; removing breaks.
- Make misuse fail to compile: a named options object, a union instead of a boolean, a validated
  value object instead of a raw primitive.
- Boundary types are dedicated. Never expose an ORM row, a database model or a framework request.
  Parse external input with a schema at the boundary.
- Errors are part of the contract. Return a closed, typed set of failures with stable codes;
  consumers match the code, not the message. Each failure states whether work happened (none,
  partial or unknown) and whether a retry is safe. Use the surface's native channel: an HTTP
  status with an RFC 9457 problem-details body, a typed error class in a library, a non-zero exit
  in a CLI. No stack trace, internal id, SQL, secret or personal data crosses the boundary.
  `void-devex-audit` audits the full agent-ready error contract.
- An additive change is minor. Removing, renaming, narrowing an input, adding a required output or
  changing an error code breaks: ship a new major, or deprecate first (mark it with the
  replacement, run both for a stated window, remove in the next major). A new error variant is
  additive only when consumers already have a default branch.
- A network mutation that a client may retry accepts an idempotency key. A collection that can
  grow is paginated with a stable cursor from the first version.

## Banned by default

DI containers, CQRS, mediator dispatch, event sourcing, a generic `Repository<T>`, anemic models
with public setters, and `*Manager`, `*Helper` or `*Util` services. Bringing one back is a
decision recorded with `void-decide`.

## Enforcement

Review checks direction and contracts. For folder rules, start from
`references/dependency-cruiser.json`: copy it to the repository root as
`.dependency-cruiser.json`, rename its layer paths to the project's folders, and run `depcruise`
on the sources in CI. It blocks domain imports of use-cases, adapters or infrastructure, use-case
imports of adapters or infrastructure, infrastructure imports of the domain, imports across
contexts and cycles, type-only imports included. A rule covers only the paths it names: check
that they match the project before claiming enforcement. This repository runs the reference
against fixtures in its own CI.

## Boundaries

`void-functional` owns `Result`, unions and purity inside the domain. `void-tdd` owns tests at the
interface. `void-security` owns validation and authorization at trust boundaries.
`void-async-safety` owns retries and delivery. `void-migrations` owns schema changes.
`void-refactor` carries out a move this skill decides.
