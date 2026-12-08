---
skill: route-group-decision
pack: harness-nextjs
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-route-group-decision

Route groups and layout ownership remains the subject. P3.3 replaces copied framework recipes with
bounded decisions and the standard owners that can actually check them.
No removal is inferred from absence of use.

## Classification of the previous guidance

| Previous group | Decision | Replacement owner and retained judgment |
|---|---|---|
| Fixed directory tree, naming catalog and mandatory two-route gate | Remove recipes and arbitrary thresholds | Installed route-group documentation owns syntax. Layout and ownership needs decide grouping. |
| Layout auth gate, trusted descendants and cache by group name | Remove and correct | void-security and the application data/action/handler owners own access checks. Layout presentation is insufficient. |
| Webhook group prohibition, one root and sibling-only layouts | Correct | Route groups preserve URLs. Next build owns path conflicts; navigation between root layouts requires a full page load. |
| Root line cap, nesting ban and mandatory group ADR | Remove blanket procedure | Existing project decision policy owns consequential decisions; ordinary organization needs no new review. |
| Shared shell, public URLs and independent regions | Retain judgment | Choose layout scope from the experience; use parallel routes only for independent route state. |

## Evidence and limits

Official documentation establishes the framework contract. No route build, navigation or authorization experiment ran. A future affected application owns its route conflicts, navigation and direct data-access proof.

The 2026-12-08 research and type-probe reports were reused, not rerun.
The skill retains no code example. Existing skill checks prove structure and references;
withWebhookSafety tests cover the webhook wrapper, not this subject.
Official references and adaptation rationale live in the skill's `.source`.
No new prose test, demonstration app, general review gate or chained standard load is introduced.

## Historical rationale

The 2026-06-01 audit treated trust-boundary groups and a three-condition gate as the native convention. The factual layout guarantee is withdrawn; layout ownership remains useful.
