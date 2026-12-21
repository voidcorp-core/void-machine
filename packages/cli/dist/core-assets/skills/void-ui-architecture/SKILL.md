---
name: void-ui-architecture
description: Decide where UI code runs and who owns its state. Server and client boundary, URL, stale responses, caching, forms, failure states, routes. Use when building app screens.
---

# UI architecture

Decide who owns each value and where each piece of code runs before choosing a library.
Framework specifics are in `references/stack-examples.md`; read it when the changed paths match.

## Where code runs

- Keep data access and confidential dependencies in server-owned modules behind services, and
  check input and authorization there.
- Put browser APIs, event handlers, state and effects in a client boundary. Keep it narrow
  without splitting coherent UI.
- Follow the import graph: a client marker makes a module and everything it imports client code,
  except a server function, which the client calls by reference. A module without the marker is
  not server code for that reason.
- Client code is also rendered to the initial HTML on the server unless the project skips server
  rendering for it. A browser API read during render then fails there or mismatches at hydration;
  read it in an effect or a handler.
- Server output passed to a client component stays server output; the client cannot run it
  again. A new server result needs a navigation or a server call.
- Cross the boundary only with values the framework serializes. Keep secrets and server-only
  modules out, and let the build reject a server-only import.
- Choose boundaries from the route's measured dependency graph and interaction cost, never from a
  fixed ratio.

## Who owns state

- Shareable navigation, filters and selection belong to the URL.
- Durable authoritative data belongs to the server, read through the project's fetching and cache.
- A temporary interaction or an unsaved draft is local state at its useful owner.
- Several components on one concern share the closest common owner: props, a reducer or a context.
- Cross-tree client state uses a store only when it simplifies lifetime and updates.
- Keep one owner per concern. A client cache or a draft never becomes the authority.
- Never put a confidential value in a URL. Measure a slowdown before changing the mechanism.
- To change the URL, copy the search parameters and change only the intended key. Keep repeated
  keys. Choose push or replace from the back and forward journey.
- An optimistic update defines its pending, rejected and reconciled states. It needs no offline
  queue.

## Server responses

- A read started before a confirmed mutation never overwrites that mutation's result: ignore,
  abort or merge it, or read again.
- A read error stays visible until authoritative data for the same scope replaces it. A mutation
  success that does not return that data does not clear it.
- A response replayed under an idempotency key describes the original request unless the contract
  says otherwise. It never overwrites newer state.

## Caching

- Decide the permitted staleness and the sharing scope before keys and invalidation.
- Read request identity outside a shared cache, authorize near the data and pass the authorized
  values explicitly. A URL or a route group does not prove authorization.
- Invalidate from the data that actually changed. A navigation does not replace invalidation.
  Choose stale-while-revalidate or immediate freshness from the mutation's actual requirement.
- Types and a build prove configuration, not freshness or isolation: exercise the route with
  distinct identities and controlled data. One log or a development refresh proves no cache
  behaviour.

## Forms

- One owner holds the shared input constraints for client and server. The server validates again
  and authorizes; a client parse authorizes nothing.
- Keep raw input and parsed output types apart when the schema transforms values.
- Read repeated fields as a list; converting a whole form to an object loses them.
- Await the submission and handle expected and unexpected rejections. Keep entered values and
  show an actionable message. Offer a retry only when the error contract says one is safe; check an
  unknown outcome first. Reset only after confirmed success. A pending flag is not a server lock or
  an idempotency key.
- Give each control a persistent label, associate its error text and expose its invalid state.
  After an invalid submission, move focus to the first invalid control or to an error summary.
  Render a form-level rejection once.

## Waiting, failure and missing states

- Place a boundary around content that waits or fails on its own, and keep the useful UI around it.
- Handle expected failures as values at their owner, and event-handler failures in the handler.
  Show no server detail to users; correlate with the error report instead of reporting in every
  boundary.
- Missing-resource UI is separate from failure UI. Once streaming starts the status can stay 200:
  verify the status, the UI and indexing separately.

## Routes

- Give a destination a route when it needs an address, an incoming link or history; otherwise
  keep local state.
- Group layouts by shared navigation and access. Keep public routes reachable while signed out; a
  redirect must not remove the only navigator that can show its destination.
- Separate session restoration from a confirmed signed-out state, and decide where an incoming
  link resumes.
- Route protection controls navigation only. The server authorizes data.
- Define the back and dismiss destinations, including when the app opens directly on a nested
  screen.

## Proof

Exercise the change through the real router, build and rendered route: invalid input without a
mutation, then valid input; server and network rejection; retry; response order (a read resolving
after a mutation, a failed read followed by a successful mutation, a replay after the resource
changed); back and forward; reload; focus; and the initial HTML before hydration. For navigation,
also check signed-out public access, protected access, session restoration, sign-out and the
rejection of an unknown destination. A pure function or a type check proves no navigation,
hydration or caching. Report the checks not run.

## Boundaries

`void-architecture` owns the services behind the UI. `void-security` owns authorization.
`void-accessibility` owns names, keyboard and focus. `void-frontend-design` owns the visual layer.
`void-observability` owns error reports. `void-async-safety` owns server idempotency.
