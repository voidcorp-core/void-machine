---
skill: state-architecture
pack: harness-react
status: shipped
strategy: reduce
audit_date: 2026-12-09
---

# React state ownership judgment

The initial native guidance from 2026-06-01 imposed a rigid tier order and component-depth thresholds.
Retain authority, scope, lifetime and reconciliation choices instead. Context remains valid;
server authority does not require RSC, and an optimistic interaction does not require an offline queue.

Sources read on 2026-12-08: React 19.3 [shared state](https://react.dev/learn/sharing-state-between-components),
[Context](https://react.dev/reference/react/useContext), [reducer and Context](https://react.dev/learn/scaling-up-with-reducer-and-context),
and [optimism](https://react.dev/reference/react/useOptimistic).
The [Next 16.5.0 page contract](https://github.com/vercel/next.js/blob/v16.5.0/docs/01-app/03-api-reference/03-file-conventions/page.mdx)
replaces the removed generic synchronous searchParams example; its generated types own the interface.

A real Node 26.14.0 URLSearchParams probe used `tag=a&tag=b&sort=old&empty=&q=a%2Bb`.
Object.fromEntries lost the first tag. Cloning and setting only sort preserved all unrelated tuples
and left the original input intact, consistent with the [URL standard](https://url.spec.whatwg.org/#interface-urlsearchparams).
This existing result justifies the instruction without installing React or a router.

Router history, reload, focus, scroll, cache freshness and hydration need the actual consumer journey.
No such consumer execution is claimed here. Profile only an observed update-cost problem;
no test should enforce arbitrary sibling counts, prop depth, library preference or frequency thresholds.

2026-12-18, server response reconciliation. The v9 A/B/C ablation (cohort 2026-12-09) built the same
React booking screen 18 times under three doctrine sizes. Every arm shipped at least one silent wrong
state: a late initial read erased a confirmed create, a create or cancel cleared a load error over a
partial list, or a replayed create showed a cancelled booking as active. This pack was not in the
benchmark corpus, and the skill only asked how stale responses are reconciled. Three rules now answer
that question, with a matching verification line. They are not measured: no cohort ran with them.
