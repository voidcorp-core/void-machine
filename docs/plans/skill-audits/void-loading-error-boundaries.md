---
skill: loading-error-boundaries
pack: harness-nextjs
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-loading-error-boundaries

Loading, failure and recovery boundaries remains the subject. P3.3 replaces copied framework recipes with
bounded decisions and the standard owners that can actually check them.
No removal is inferred from absence of use.

## Classification of the previous guidance

| Previous group | Decision | Replacement owner and retained judgment |
|---|---|---|
| Boundary table, route tree and per-fetch file workflow | Remove catalog; correct capture scope | Next owns special files. error does not catch its own layout/template or every event handler; expected errors remain values. |
| Skeleton markup, spinner ban and line-count recipe | Remove templates; retain useful shell | Actual content and void-accessibility own loading presentation and focus. A boundary is justified by independently waiting or failing content. |
| Sentry useEffect template, digest as provider ID and mandatory local capture | Remove and correct | void-observability and instrumentation own reporting and correlation. Avoid duplicate capture and exposed server details. |
| reset as network retry, always-Error value and untyped global fallback | Remove recipes; retain recovery distinction | Installed Next recovery API owns reset/retry semantics; narrow thrown values. Global error replaces the root and needs html/body. |
| DB/params/notFound recipe and guaranteed HTTP 404 | Remove recipe; correct streaming claim | Actual route owns missing-resource behavior. Streaming may retain HTTP 200; inspect status, UI and indexing separately. |

## Evidence and limits

Next 16.5.0 documentation establishes the retry/reset distinction and streaming behavior; earlier consumers must check their version. No rendering, failure, recovery, status or focus experiment ran. The future affected route owns those observations.

The 2026-12-08 research and type-probe reports were reused, not rerun.
The skill retains no code example. Existing skill checks prove structure and references;
withWebhookSafety tests cover the webhook wrapper, not this subject.
Official references and adaptation rationale live in the skill's `.source`.
No new prose test, demonstration app, general review gate or chained standard load is introduced.

## Historical rationale

The 2026-06-01 audit favored local boundaries and matching skeletons, but made Sentry capture universal. Preserve the UX decision, withdraw the universal capture and file-count rules.
