---
skill: rate-limit-strategy
pack: harness-server
status: shipped
strategy: native
target_loc: 250
audit_date: 2026-06-01
---

# Audit: harness-server:rate-limit-strategy

**Need.** `harness:security-guidance` says "rate limit at every boundary" but doesn't tell devs HOW to pick window/max/key. Result: identical limits everywhere (over-tight on reads, under-tight on auth-adjacent). This skill ships the void-harness presets per action class.

**Wins.** Preset table by action class (read, write, login, password-reset, 2FA, LLM, upload, webhook, public form). user/IP/both key strategy. Sliding-window default with token-bucket exceptions. Progressive lockout for auth.

**Loses to.** Stateless internal services with no user concept (use a token/API-key bucket model, not user/IP).

**Composes with.** `harness:security-guidance` (doctrine). `harness:async-safety` (webhook + job retry interacts with rate limits). `harness-server:server-action` (rate limit config in defineAction). `harness-server:webhook-handler-pattern` (per-source rate limit). `harness:llm-cost-discipline` (LLM rate limits = cost control).

**Why not in core.** Concrete presets are server-pack specific. Generic "rate limit obligatoire" doctrine lives in `harness:security-guidance`.


## 2026-12-09 — P3.6d residual guidance

The original audit above is historical. This section supersedes its current promises.
The skill name remains; no retirement or consumer migration occurs in this unit.

Keep identity/proxy trust, action scope, budget, burst, combined admission and provider
failure policy. The old preset table had no universal workload basis. An untrusted first
forwarded address was not a safe key; the webhook example even applied a different quota.

| Removed responsibility or claim | Better owner or proof |
| --- | --- |
| Universal thresholds and shared algorithm | Consumer traffic, cost and chosen limiter semantics |
| Inline SDK/first-IP tutorial | Installed SDK and trusted deployment proxy contract |
| Custom progressive lockout | Adopted authentication provider protections |
| Exact sliding-window/no-burst promise | Upstash's documented approximation |
| Timeout treated as ordinary permission | Explicit consumer policy and SDK outcome reason |
| HTTP errors, retries and diagnostics recipes | Core API, security, async safety and observability |

Local doubles can prove policy decisions, not Redis atomicity or distributed behavior.

Sources and research versions are in the skill `.source`. Removals follow existing
owners and concrete contract defects, never absence of usage. No new logic, SDK,
backend or consumer configuration is introduced. Existing Squawk, webhook, Next and
React evidence is reused without rerunning probes. Consumer builds and Redis/auth/DB
operations remain unexecuted; harness builds cannot certify those boundaries.
