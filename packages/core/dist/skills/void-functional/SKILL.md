---
name: void-functional
description: Pure functions, typed errors, discriminated states and safe TypeScript narrowing. Use when editing TypeScript, modeling data flow or reviewing assertions, exhaustiveness and effect boundaries.
---

# void-functional

The domain decides in pure code; adapters touch the world. Expected failures are values, choices
are types, and immutability is the default. Attribution: `.source`.

## Functional core, imperative shell

The shell reads the request, row or message, calls the core with values, then writes the result.
The core takes typed input, returns typed output and performs no I/O. Time, randomness and ids are
read through ports in the shell and passed in as values: an injected port makes an effect
replaceable, not pure. This is the hexagonal boundary seen from the inside.

## Errors as values

Return expected failures (validation, business rules, known external failures) as a value:

```typescript
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
```

Use the project's own `Result` when it has one. A `Result` does not make code exception-free:
callbacks and awaited dependencies can still throw. Translate expected external failures in the
adapter; let truly unexpected failures (database down, broken invariant) throw to the top-level
handler.

## Choices are types

A choice with several variants is a discriminated union, not a set of flags; transitions are
functions on specific variants, so the compiler refuses an invalid one. Prove exhaustiveness: after
the handled cases, assign the rest to `never`. A `default` branch alone is no proof, and Biome
`useExhaustiveSwitchCases` accepts one.

## Compiler and linter

The project's `tsconfig.json` owns the options; the harness installs none. When strictness is
missing, propose it as an ordinary change and check the compiler the typecheck script runs:
`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`noPropertyAccessFromIndexSignature`, `noImplicitOverride`, `noImplicitReturns`,
`noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, and `erasableSyntaxOnly` on TypeScript 5.8
or later (an older compiler rejects it). `verbatimModuleSyntax` changes how files emitted as
CommonJS must import; read its documentation before enabling it in a CommonJS project.

- Reject explicit `any` with the linter and implicit `any` with strict typechecking; take
  `unknown` and narrow it.
- Prefer literal unions or `as const` objects to enums; Biome `noEnum` alone exempts const and
  ambient enums.
- An assertion changes what the compiler accepts, not what the value is. Prefer inference,
  narrowing and `satisfies`; keep any other assertion local and backed by a checked guarantee,
  such as a smart constructor returning `Result` behind a brand.
  Never use a double assertion to hide an incompatibility. Validate external input at runtime
  (`void-security`).

## Values

- Immutable by default: `readonly` fields and arrays, updates by spread. Mutate only inside a
  private scope or a measured hot path, and return an immutable result.
- Model absence on purpose: an optional property may be missing, while a `T | undefined`
  property must be present; under `exactOptionalPropertyTypes` they differ, and a present
  `undefined` overrides a default in a spread. Use `T | null` when explicit absence is part of a
  contract, an `Option` when named cases help. Never leave `null | undefined` ambiguous.
- Compose functions; use a class hierarchy only for a framework need. Curry only when partial
  application is used at several call sites.

## Not by default

Effect-TS, fp-ts, monad transformers and point-free style are not defaults; a project that needs
them adopts them deliberately. Where the core and shell split sits belongs to
`void-hexagonal-architecture`, aggregates to `void-domain-driven-design`, and test design to
`void-tdd`.

Run the configured typecheck and linter, and confirm their severity and file coverage before
claiming a rule is enforced.
