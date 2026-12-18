---
name: void-state-architecture
description: Choose React state authority, scope and lifetime across URL, server data, local state, shared context and client stores. Preserve navigation semantics and use measured update cost when selecting tooling.
---

# state-architecture

Choose who owns the value before choosing a storage library.
The same screen can combine server data, a local draft and a shareable URL selection without duplicating authority.

## Choose the owner

| Need | Starting point | Decision that remains |
|---|---|---|
| Shareable navigation, filters or selection | Router path or search parameters | Which changes create history, preserve orientation or restore a prior view? |
| Durable authoritative data | Server service and the project's fetching/cache mechanism | How are changes revalidated and stale responses reconciled? |
| Temporary interaction or unsaved draft | Local state at its useful owner | What must survive unmount, navigation or refresh? |
| Several components editing one concern | Closest useful common owner, props, reducer or Context | Which consumers need updates, and how long should that state live? |
| Cross-tree client state with demonstrated needs | Existing store with appropriate subscriptions | Does it simplify lifetime and updates enough to justify the dependency? |
| Client caching of server data | Existing query/cache mechanism | Which refetch, optimistic or real-time behavior does the product require? |

Server authority does not require RSC. A client cache or editable draft can represent server data without becoming its authority.
A durable local draft can be valid; surviving refresh does not automatically imply a server or URL value.
Avoid putting confidential values in URLs. Use `void-security` for the relevant trust boundary.

## Preserve URL semantics

1. Read and write through the installed router's API and generated types.
   Next-specific `searchParams` behavior belongs to its framework contract, not a generic synchronous React prop.
2. Clone `URLSearchParams`, then change only the intended key with `set`, `append` or `delete` as appropriate.
   `Object.fromEntries` collapses repeated keys; preserve unrelated tuples and use `getAll` for multi-valued fields.
3. Check back/forward navigation, reload, links, focus and scroll against the intended journey.
   Choose push versus replace from that behavior. Preserve useful orientation through the actual router.

## Scope and update cost

Context is a valid way to share state and dispatch. A changed provider value updates its consumers;
the actual cost depends on scope and rendered work. Measure a reported slowdown before changing the mechanism.
No fixed sibling count, prop depth or update frequency determines whether a store is needed.
Keep one owner per concern and avoid parallel sources of truth with unclear reconciliation.

Optimistic updates can work with server fetching and actions. Define pending, rejection and reconciliation behavior.
A durable offline queue serves a separate requirement; do not add one for every optimistic interaction.

## Reconcile server responses

1. A read started before a confirmed mutation never replaces the result of that mutation.
   Ignore, abort or merge the older response, or read again after the mutation settles.
2. A read error stays visible until authoritative data for the same scope replaces the partial data.
   A mutation success that does not return that data does not clear it.
3. Unless the API contract says a replay returns current state, a response replayed under an
   idempotency key describes the original request. Do not let it overwrite newer known state;
   read the resource again or keep the newer state.

## Verify the affected behavior

Exercise lifetime, shared edits, navigation and stale-response handling where the change makes them relevant.
For optimism, control success/rejection and response order; confirm the intended recovery.
For server reads, resolve the initial read after a mutation, fail a read and then succeed a mutation,
and replay a mutation after the resource changed.
Use the real router and cache integration for claims about history or server refresh.
The pure URL API check does not prove navigation, hydration or persistence.

## Composition

- `void-client-vs-server-component` owns RSC import boundaries when the framework supports them.
- `void-form-pattern` owns submission and error UX for a form scoped to its useful owner.
- `void-offline-first-mutation` applies only when durable offline writes are required.
- `void-cache-component-pattern` owns the applicable Next server-cache contract.
- `void-async-safety` owns server-side idempotency and replay; this skill owns how the client treats a replayed response.
