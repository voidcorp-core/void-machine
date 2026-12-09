---
skill: env-validation
pack: harness-server
status: shipped
strategy: native
target_loc: 250
audit_date: 2026-06-01
---

# Audit: harness-server:env-validation

**Need.** "Validate env" is an old principle that's still broken in 50% of projects. process.env.X scattered everywhere, optional fallbacks hiding config bugs, NEXT_PUBLIC_* leaking secrets. This skill ships the @repo/core/env pattern (Zod-validated, fail-at-boot) + the per-runtime sanity.

**Wins.** Canonical Zod schema split (server vs client). Per-runtime table (Node/Edge/browser). .env.example discipline. Anti-pattern list (fallback, non-null assertion, NEXT_PUBLIC for secrets).

**Loses to.** Single-file scripts (use direct process.env). Apps where env is < 3 variables (overhead > benefit).

**Composes with.** `harness:security-guidance` (env-as-trust-boundary). `harness-server:server-action` (actions import env). `harness-server:webhook-handler-pattern` (secrets via env). `harness-nextjs:instrumentation-setup` (DSN via env). `no-process-env-in-app` hook (mechanical enforcement).

**Why not in core.** Server-side concern; client env (NEXT_PUBLIC_*) overlap exists but the validation pattern is server-pack territory. Single-app frontend tools have different patterns.


## 2026-12-09 — P3.6d residual guidance

The original audit above is historical. This section supersedes its current promises.
The skill name remains; no retirement or consumer migration occurs in this unit.

Keep this skill for public exposure, required/optional status, import separation and
actual validation timing. The old fail-at-boot claim did not follow from an unused import;
the mixed server/client module and cast did not prove a separate bundle.

| Removed responsibility or claim | Better owner or proof |
| --- | --- |
| Mixed-module schema tutorial | Consumer Zod schema plus separate server/client exports |
| Guaranteed startup failure | Actual consumer initialization path |
| Edge public-only rule | Deployment injection contract and Next Edge documentation |
| Secret-manager walkthrough | `void-security` |
| Bundle isolation inferred from a branch | Framework marker and actual consumer build |

The existing env hook stays unchanged; lexical checks are not complete boundary evidence.

Sources and research versions are in the skill `.source`. Removals follow existing
owners and concrete contract defects, never absence of usage. No new logic, SDK,
backend or consumer configuration is introduced. Existing Squawk, webhook, Next and
React evidence is reused without rerunning probes. Consumer builds and Redis/auth/DB
operations remain unexecuted; harness builds cannot certify those boundaries.
