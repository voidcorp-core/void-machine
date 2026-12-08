---
skill: void-install-prompt-ux
pack: harness-pwa
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-install-prompt-ux

The skill retains useful timing, placement, capability detection and respect for dismissal.
The browser owns prompt availability; the product owns when to offer its control.

| Removed guidance | Better owner or evidence |
| --- | --- |
| React prompt component and unconnected cooldown example | Existing UI implementation and tests for rejection, concurrent clicks and unavailable storage |
| Universal visit/time thresholds and 90-day browser cooldown | Product decision; no universal browser timing contract was established |
| SW readiness required before installation help | Browser capability and separate manual/programmatic installation contracts |
| Accepted prompt means standalone navigation; window mode means installed everywhere | Actual reported outcome and current-window display state |
| Lighthouse PWA installability gate | Retired audit; inspect supported browser behavior directly |

## Evidence and limits

The preparation inspected the old component; it did not execute an installation journey.
Missing overlap protection, prompt rejection handling and storage failure handling were inspection findings.
The browser requires a user gesture and permits one prompt per event instance, not one per page load.
UI simulations can verify these component states but cannot prove natural event emission or installation.
No new test or browser run claims otherwise. Natural prompt emission is not made a deterministic CI gate.
`void-accessibility` owns control semantics; `void-manifest-checklist` owns served metadata.
Source URLs and consultation context are preserved in `.source`.

## History

The June 2026 native audit favored engagement thresholds, a custom button and a Safari fallback.
The benefit, placement and fallback decisions remain; the thresholds and copied component are superseded.
The reason is more accurate browser contracts and existing UI ownership, not non-use of this skill.
