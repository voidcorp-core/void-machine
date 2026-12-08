---
skill: turbo-pipeline-tuning
pack: harness-monorepo
status: shipped
strategy: distill
target_loc: 250
audit_date: 2026-06-01
---

# Audit: harness-monorepo:turbo-pipeline-tuning

**Need.** Turborepo's value is incremental caching; misconfigured `outputs`, `dependsOn`, or `cache: true` quietly break the cache (stale builds shipped) or kill it entirely (full rebuild every CI run). Most teams stumble through this by trial-error.

**Wins.** "Bug → cause → fix" table covers the 5 most common pipeline failures. Explicit guidance on when to LEAVE `inputs` alone (default is right). Remote-cache decision gate (≥3 devs OR ≥10 CI runs/day OR ≥1min build).

**Loses to.** Single-app projects (no `turbo.json`). Tasks that run < 1s (not worth pipeline overhead).

**Composes with.** `harness-monorepo:service-package` (new packages declare their tasks). `harness-monorepo:dependency-direction` (`^build` needs accurate package.json deps). `harness:tdd` (`test` task must have `"outputs": []`).

**Why not in core.** Turborepo-specific tooling and config. Single-app build tools (Vite, Next.js standalone) have different pipelines.

**Sources.** Turborepo docs, Vercel best-practices guide, distilled by repeated stumbles on real monorepos.


## P3.2b correction, 2026-12-09

The original tutorial above is historical. The reduced skill retains task graph,
cache input and artifact judgment, grounded in the official Turbo 2.11.14
configuration and run references linked in its .source.

Omitted outputs and an empty array both cache no files. Configured inputs replace
default behavior; $TURBO_DEFAULT$ preserves it when extending. Bare tasks name the
same package, whereas package#task names another. Persistent tasks cannot be
dependencies; with runs companions without proving application readiness.
The documented diagnostics are --verbosity=2 or -vv, and --summarize describes
an actual run. Test reports may need declared outputs. Source exports depend on
a capable consumer; compiled exports require their own artifacts.

The remote-cache thresholds, numeric speed claims and deterministic symptom/fix
table are removed. A dry graph or cache-hit log alone does not prove compilation,
input invalidation or artifact restoration. This repository still uses its
existing pnpm build. No Turbo installation or execution is claimed.
