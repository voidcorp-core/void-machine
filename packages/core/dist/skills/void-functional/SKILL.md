---
name: void-functional
description: Pure functions, typed errors, discriminated states and safe TypeScript narrowing. Use when editing TypeScript, modeling data flow or reviewing assertions, exhaustiveness and effect boundaries.
---

# functional — voidcorp craftsman edition

The domain decides in pure code. The world translates in adapters. Expected failures are values, not exceptions. Choices are types, not flags. Immutability is the default; mutation earns its place.

This is `void-hexagonal-architecture`'s boundary viewed through a different lens — Bernhardt's functional core / imperative shell. Inside the hexagon: pure. At the adapters: effects.

**Attribution**: see `.source` in this directory. Foundation: Wlaschin "Domain Modeling Made Functional," Mark Seemann "Code That Fits in Your Head," Bernhardt "Functional Core, Imperative Shell," Khorikov.

---

## Pure by default

A function is **pure** if (a) same input → same output, (b) no observable side effects.

Most domain logic should be pure. Side effects (DB writes, network calls, logging, time, randomness) live at adapter boundaries — outside the pure core.

### Injected ports expose effects

Calling injected ports makes dependencies explicit and replaceable in tests.
It does not remove their effects or guarantee determinism, even with the same
port object. An async function that awaits an effectful port remains effectful.

For an invoice, the shell obtains the identifier and current time through ports,
then passes those observed values with the order to the pure calculation.
The shell also sends analytics and performs other I/O. The core receives values;
it does not call the clock, random generator or other effectful ports.

---

## Functional Core / Imperative Shell (Bernhardt)

All decisions happen in pure code (the "core"). All side effects happen in the "shell" (adapters).

```
shell (adapters) → core (pure decisions) → shell (effects)
```

The shell:
- Reads from outside (HTTP request, DB row, queue message)
- Calls the core with the relevant input
- Writes the result back outside (HTTP response, DB write, queue publish)

The core:
- Takes typed input
- Returns typed output (often `Result<T, E>`)
- No I/O or side effects; receives observed time and random values from the shell

This boundary IS the `void-hexagonal-architecture` boundary. Same line, different framing.

---

## Errors as values — `Result<T, E>`

Expected failures (validation error, business rule violation, expected external failure) are values.

The standardized shape, published in `@voidcorp/pack-monorepo/result`:

```typescript
type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export function map<T, U, E>(r: Result<T, E>, fn: (t: T) => U): Result<U, E> {
  return r.ok ? ok(fn(r.value)) : r;
}

export function flatMap<T, U, E>(
  r: Result<T, E>,
  fn: (t: T) => Result<U, E>,
): Result<U, E> {
  return r.ok ? fn(r.value) : r;
}
```

### Usage

```typescript
async function checkout(
  deps: CheckoutDeps,
  input: { cartId: CartId },
): Promise<Result<OrderConfirmation, CheckoutError>> {
  const cart = await deps.orders.findCartById(input.cartId);
  if (!cart.ok) return cart;

  const payment = await deps.payment.charge(cart.value.total);
  if (!payment.ok) return err({ kind: 'payment_failed', cause: payment.error });

  return ok({ orderId: cart.value.id, confirmedAt: deps.clock.now() });
}
```

The signature describes typed success and expected failures when `checkout` resolves.
Neither `Result<T, E>` nor `Promise<Result<T, E>>` guarantees exception-free execution.
`map` and `flatMap` propagate callback exceptions; awaited dependencies can reject.
Translate expected external failures at adapter boundaries. `tryCatch` and
`tryCatchAsync` provide explicit capture when that translation is appropriate.

### Exceptions for the unexpected

Exceptions remain for truly unexpected bugs (DB down, network timeout, invariant violation that should be impossible). Sentry catches them. Domain code does not litter `try/catch` for these.

```typescript
// expected business failure → Result
function withdraw(account: Account, amount: Money): Result<Account, InsufficientFundsError>;

// unexpected technical failure → throw, let it bubble
async function chargeWithRetry(stripe: StripeClient, ...): Promise<Charge> {
  // network errors, retries, etc. — exceptions are fine here
}
```

---

## Algebraic Data Types (sum types)

A choice with N variants is a discriminated union. Not a flag bag.

```typescript
type Order =
  | { kind: 'draft'; id: OrderId; items: LineItem[] }
  | { kind: 'submitted'; id: OrderId; items: LineItem[]; submittedAt: IsoDate }
  | { kind: 'confirmed'; id: OrderId; items: LineItem[]; confirmedAt: IsoDate; tableNumber: number }
  | { kind: 'cancelled'; id: OrderId; reason: string; cancelledAt: IsoDate };

// transitions are functions on specific variants
function confirm(
  o: Order & { kind: 'submitted' },
  tableNumber: number,
  now: IsoDate,
): Order & { kind: 'confirmed' } {
  return { kind: 'confirmed', id: o.id, items: o.items, confirmedAt: now, tableNumber };
}
```

The compiler refuses `confirm(draftOrder, ...)`. Use `void-domain-driven-design`
for aggregate state machines and meaningful branded values.

### Exhaustiveness needs proof

Handle every variant. When effective compiler or lint checks do not prove this,
assign the remaining value to `never` after the handled cases:

```typescript
function orderLabel(order: Order): string {
  switch (order.kind) {
    case 'draft': return 'Draft';
    case 'submitted': return 'Submitted';
    case 'confirmed': return 'Confirmed';
    case 'cancelled': return 'Cancelled';
    default: {
      const unhandled: never = order;
      throw new Error('Unhandled order state', { cause: unhandled });
    }
  }
}
```

A fallback branch alone is not proof: Biome `useExhaustiveSwitchCases` accepts
`default`. Check the project's effective coverage before relying on that rule.

## TypeScript guarantees

The project's `tsconfig.json` owns compiler options; the harness installs none. When
strictness is missing, propose it as an ordinary change, and verify the compiler the
typecheck script actually runs:

```json
{ "compilerOptions": { "strict": true, "noUncheckedIndexedAccess": true,
  "exactOptionalPropertyTypes": true, "noPropertyAccessFromIndexSignature": true,
  "noImplicitOverride": true, "noImplicitReturns": true, "noFallthroughCasesInSwitch": true,
  "verbatimModuleSyntax": true, "erasableSyntaxOnly": true } }
```

`erasableSyntaxOnly` rejects enums and constructor parameter properties on
TypeScript 5.8 or later; an older compiler refuses the option itself, so leave it out
there. `verbatimModuleSyntax` refuses `import` syntax in files emitted as CommonJS. Use literal unions or `as const` objects for named
choices. Biome `noEnum` alone exempts const and ambient enums.

Reject explicit `any` with the project's syntax-aware linter and implicit `any`
with strict typechecking. Use `unknown` and narrow before use.

Assertions change compiler acceptance; they do not validate values. Prefer
inference, generics, narrowing and `satisfies`. Validate external input at runtime
before treating it as trusted; `void-security` owns that boundary.

- `as const` preserves literal information.
- Other assertions stay local, backed by verified interoperability guarantees or
  checked invariants. Domain branding belongs to `void-domain-driven-design`.
- Do not use a double assertion to hide an unexplained incompatibility or bypass
  narrowing of `unknown`. Review the guarantee, without a lexical ban or
  per-assertion approval procedure.

---

## Immutability defaults

```typescript
// preferred
type User = { readonly id: UserId; readonly email: Email; readonly createdAt: IsoDate };
const users: readonly User[] = [...];

// updates produce new values
const updated = { ...user, email: newEmail };
const usersPlusOne = [...users, newUser];
```

Mutation in place is an exception:

- Performance hot paths (large array transforms, with tests proving the win)
- Builder-style construction inside a private scope (then `return` an immutable result)

The companion `void-code-review` flags mutation in domain code without justification.

---

## Model absence explicitly

Choose the representation that matches the contract and handle it exhaustively:

- `T | undefined` or an optional property for an absent setting or field;
- `T | null` when explicit absence is part of an API, persistence or domain contract;
- `Option<T>` when named `some`/`none` cases clarify domain behavior.

Avoid unexplained `null | undefined` ambiguity. Preserve strict typing and
`exactOptionalPropertyTypes`: an optional property may be missing, while a present
`T | undefined` property still exists. There is no universal lexical ban on `null` and no
annotation required to use a legitimate nullable contract.

---

## Composition over inheritance

Build behavior by composing functions.

```typescript
// composition: `pipe` takes the value first, then each stage
const sendWelcomeEmail = (user: User) =>
  pipe(user, buildEmailPayload, withWelcomeTemplate, withSignature, send);
```

A `pipe` helper is in `@voidcorp/pack-monorepo/pipe`:

```typescript
export function pipe<A>(value: A): A;
export function pipe<A, B>(value: A, f1: (a: A) => B): B;
export function pipe<A, B, C>(value: A, f1: (a: A) => B, f2: (b: B) => C): C;
// ... up to ~10 stages, fully typed
```

Class hierarchies are an exception with a documented reason (framework integration, React error boundary).

---

## Banned (by default)

### Effect-TS / fp-ts as runtime dependency

Rejected as default. Available as opt-in via a future pack when a project needs structured concurrency, layered effects, or rich combinators.

### Haskell-style point-free / monad transformers / `traverse` / `applicative`

Reject as default vocabulary. Use plain TS function parameters and the minimal `Result` / `Option` / `pipe` helpers. Consumers reaching for richer combinators adopt fp-ts or Effect-TS as a pack.

### Ambiguous absence

Do not mix missing, unknown and explicitly empty values without a defined contract.

### Throwing for expected domain failures

Use `Result<T, E>`. Throw only for the unexpected.

### Currying as default

Curry when partial application is actually used at multiple call sites. Otherwise plain multi-arg.

### Side effects inside "pure" functions

Move effectful port calls to the shell. Pass their observed values to the pure core.

---

## Verification

Run the project's configured typecheck and syntax-aware linter; confirm their
severity and file coverage before claiming enforcement. Behavioral tests and review
verify absence handling, assertion guarantees and functional boundaries. A literal
scan cannot establish those properties.

---

## Composition with other skills

- **`void-hexagonal-architecture`**: the boundary is the same. Functional core = pure domain inside hex. Imperative shell = adapters at the edge.
- **`void-domain-driven-design`**: value objects as branded types + smart constructors returning `Result`. Aggregates as discriminated unions for stateful workflows. Always-valid domain.
- **`void-tdd`**: pure functions are trivially testable. RED writes a property-style or example-based test; GREEN implements pure.
- **`void-testing`**: pure functions need no mocks. Sociable tests by default.
- **`void-refactor`**: common moves — Replace Loop with Pipeline, Replace Conditional with Polymorphism (via discriminated-union dispatch), Replace Throw with Result, Extract Pure Function.
- **`void-security`**: pure validation at trust boundaries returning `Result<Validated, ValidationError>`.

---

## Anti-rules

- MUST NOT impose Effect-TS / fp-ts / monad transformers / point-free style as defaults.
- MUST NOT decide where the functional / imperative split sits — that is `void-hexagonal-architecture`'s call.
- MUST NOT decide what an aggregate is — that is `void-domain-driven-design`'s call.
- MUST NOT decide test ergonomics — that is `void-testing`'s call.
- MUST NOT silently allow side effects in supposedly-pure functions.

---

## When you are stuck

| Problem | Solution |
|---|---|
| Should I throw or return Result? | Expected failure (validation, business rule) = Result. Unexpected (DB down) = throw, Sentry catches. |
| Need time / randomness in pure code | Read through ports in the shell; pass the observed values to the core. |
| Discriminated union with 10 variants | Either: smaller domain (the cases are unrelated, separate types), or genuinely a 10-state machine — keep it, but document. |
| Pipeline becomes 12 stages | Probably mixing concerns. Split into two pipelines, name the intermediate type. |
| Need point-free for clarity | Try named partial application first. Adopt Effect-TS / fp-ts pack only if multiple use-cases benefit. |
| Cannot avoid mutation | Confine it to a private scope. Return immutable result. Add a test proving the perf win if performance-driven. |

---

## Final rule

```
Pure by default. Errors as values. Choices as types. Effects at the boundary.
Otherwise → it is not voidcorp functional.
```

The discipline is small. The payoff is exhaustively testable domain code and a typesystem that reflects what is actually true.
