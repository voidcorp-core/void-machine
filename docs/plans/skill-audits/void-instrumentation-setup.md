---
skill: instrumentation-setup
pack: harness-nextjs
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-instrumentation-setup

Next instrumentation entry points and observed delivery remains the subject. P3.3 replaces copied framework recipes with
bounded decisions and the standard owners that can actually check them.
No removal is inferred from absence of use.

## Classification of the previous guidance

| Previous group | Decision | Replacement owner and retained judgment |
|---|---|---|
| Root-only file tree and automatic node/edge split names | Correct | Next recognizes the root or src instrumentation entry; runtime-specific helpers require explicit imports. |
| Sentry, NodeSDK, exporter and pino initialization recipes | Remove | Selected vendor SDK documentation and installed types own initialization. void-observability owns payload, privacy and sampling. |
| All OpenTelemetry forbidden on Edge and unconditional runtime recipe | Remove overgeneralization | NodeSDK requires Node; each chosen SDK and Next feature has its own runtime contract. |
| Browser useEffect provider as required bootstrap | Replace with native owner | instrumentation-client owns early browser initialization where supported; provider choice remains project-owned. |
| Capture matrix, fixed sample rates and five-throw checklist | Remove fixed recipe; retain observed delivery | Next onRequestError, chosen SDK and actual receiver own server capture. Exercise only affected wiring and avoid duplicate reports. |

## Evidence and limits

No SDK installed, telemetry callback compiled, receiver contacted or runtime initialization observed for this revision. One callback type would not prove delivery, and one process boot would not prove deployment-wide exactly-once initialization.

The 2026-12-08 research and type-probe reports were reused, not rerun.
The skill retains no code example. Existing skill checks prove structure and references;
withWebhookSafety tests cover the webhook wrapper, not this subject.
Official references and adaptation rationale live in the skill's `.source`.
No new prose test, demonstration app, general review gate or chained standard load is introduced.

## Historical rationale

The 2026-06-01 audit called the vendor bootstrap canonical. Its SDK versions and delivery were unproved; the retained subject is Next wiring, not a second observability standard.
