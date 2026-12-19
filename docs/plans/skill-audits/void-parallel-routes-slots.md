---
skill: parallel-routes-slots
pack: harness-nextjs
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-parallel-routes-slots

Independent route state and direct navigation remains the subject. P3.3 replaces copied framework recipes with
bounded decisions and the standard owners that can actually check them.
No removal is inferred from absence of use.

## Classification of the previous guidance

| Previous group | Decision | Replacement owner and retained judgment |
|---|---|---|
| Complete slot/layout trees and fabricated concatenated URL | Remove recipes and correct | Next routing owns URL matching; slots are layout props, not URL segments. |
| page.tsx as unmatched-slot fallback | Correct | default.tsx owns hard-navigation fallback, including implicit children when needed. |
| Interception marker catalog and complete gallery tree | Remove catalog; retain arrival distinction | Installed Next examples own syntax. Keep direct/full-page and soft-navigation/modal requirements. |
| Role/modal exclusions, mobile rejection and automatic per-slot cache | Remove blanket claims | Data owners authorize access; route slots alone isolate neither security nor cache. Choose from actual navigation needs. |
| Independent navigation, modal closing, refresh and history | Retain judgment and proof boundary | Actual Router transitions own correctness; void-accessibility owns focus behavior. |

## Evidence and limits

No Router simulation, Next build or browser experiment ran. Types and a build alone cannot prove state preserved across Link navigation, direct load, refresh, back or forward.

The 2026-12-08 research and type-probe reports were reused, not rerun.
The skill retains no code example. Existing skill checks prove structure and references;
withWebhookSafety tests cover the webhook wrapper, not this subject.
Official references and adaptation rationale live in the skill's `.source`.
No new prose test, demonstration app, general review gate or chained standard load is introduced.

## Historical rationale

The 2026-06-01 audit correctly questioned unnecessary routing complexity, but endorsed the wrong default-page fallback and automatic cache scopes. Those claims are corrected.
