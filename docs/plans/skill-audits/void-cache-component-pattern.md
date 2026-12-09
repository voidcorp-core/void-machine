---
skill: cache-component-pattern
pack: harness-nextjs
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-cache-component-pattern

Cache scope and freshness remains the subject. P3.3 replaces copied framework recipes with
bounded decisions and the standard owners that can actually check them.
No removal is inferred from absence of use.

## Classification of the previous guidance

| Previous group | Decision | Replacement owner and retained judgment |
|---|---|---|
| Default caching, DB/fetch examples, synchronous params and opt-out workflow | Remove and correct | Installed Next configuration, generated types and build own API compatibility. Cache Components uses explicit cache scopes. |
| use no cache security recipe and automatic URL/cookie keys | Remove and correct | Next cache contract and void-security own scope and access. A URL or accepted directive string proves neither. |
| revalidate exports, tag/path catalog and invalidation examples | Remove recipes; retain freshness choice | Installed Next API owns signatures. Select stale-while-revalidate or immediate freshness from the mutation requirement. |
| Timestamp log and private cache-debug query | Remove unsupported proof | Affected real route with controlled data and identities owns observed freshness and isolation. |
| Sharing, authorization and staleness tradeoffs | Retain judgment | Decide acceptable sharing and freshness before keys or invalidation. |

## Evidence and limits

The retained type probes used Next 16.5.0 and effective TypeScript 6.0.3 behind wrapper 6.0.2. A boolean option passed, an invalid string failed, and an unknown directive string still emitted. These prove type shape only, with skipLibCheck; no Next build, cache, authorization or rendering ran.

The 2026-12-08 research and type-probe reports were reused, not rerun.
The skill retains no code example. Existing skill checks prove structure and references;
withWebhookSafety tests cover the webhook wrapper, not this subject.
Official references and adaptation rationale live in the skill's `.source`.
No new prose test, demonstration app, general review gate or chained standard load is introduced.

## Historical rationale

The 2026-06-01 audit endorsed automatic caching and use no cache. Those claims were incorrect; they are not historical authority for this revision.
