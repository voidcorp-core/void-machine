---
skill: accessibility-check
pack: harness-react
status: retired
strategy: fuse
replacement: void-accessibility
audit_date: 2026-12-09
---

# React accessibility checklist retirement

The original 2026-06-01 audit separated doctrine from a per-component checklist.
The current core already covers that checklist's risks. The P3.5 reduction removes a second,
contradictory owner, not an unused skill. Both historical aliases resolve directly to core.

| Retired checklist subject | Existing owner and retained behavior |
|---|---|
| Semantics and ARIA | Core interactive primitives and semantic HTML; ARIA does not implement keyboard behavior. |
| Names, labels and errors | Core forms; form-pattern retains associated errors and useful submit feedback. |
| Keyboard and visible focus | Core native/composite keyboard semantics, rather than identical keys for every widget. |
| Composite and journey focus | Core primitives; form-pattern owns invalid submission, the actual router owns navigation orientation. |
| Contrast | Core contrast ratios and large-text point units; inactive-control exceptions follow WCAG. |
| Targets | Core house 44 CSS px floor, distinct from WCAG AA; project-owned helpers, no supplied Tappable. |
| Movement | Core targeted reduced-motion behavior preserving useful feedback, without a global near-zero duration. |
| Evidence | Core rendered axe, keyboard and captures, without an extra review or Lighthouse score threshold. |

## Sources and observed proof

- [WCAG 2.2, dated recommendation](https://www.w3.org/TR/2024/REC-WCAG22-20241212/)
  and [APG keyboard practices](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
  correct the old keyboard, contrast and unit claims.
- [Lighthouse scoring](https://developer.chrome.com/docs/lighthouse/accessibility/scoring)
  explains why an aggregate score does not establish accessibility.
- Real Biome 2.4.16 probes rejected an image without alt and a clickable div without keyboard handling.
  A multiline alt and a native button passed. These are static checks, not rendered or assistive proof.
  Sources: [useAltText](https://github.com/biomejs/biome/blob/%40biomejs/biome%402.4.16/crates/biome_js_analyze/src/lint/a11y/use_alt_text.rs),
  [useKeyWithClickEvents](https://github.com/biomejs/biome/blob/%40biomejs/biome%402.4.16/crates/biome_js_analyze/src/lint/a11y/use_key_with_click_events.rs).
- Existing axe CLI/core 4.14.1 rendered HTML probes rejected an unnamed button and accepted its named correction.
  Their working invocation used saved reports and `--exit`; no new axe or React rendering was needed here.
  The [CLI source](https://github.com/dequelabs/axe-core-npm/tree/722c21c130c574ad0aa52b27dc8eef12f03c89cd/packages/cli)
  and P2.11 evidence retain that version-specific limitation.

The repository's lint configuration is not automatically installed in consumers.
The React hooks keep their existing lexical behavior. Neither hook proves all eight families.
Correct names, full keyboard journeys, screen-reader announcements and RSC builds remain distinct checks.
No usage inference, application fixture, new dependency or consumer compatibility claim justifies this retirement.

## Delivery

The existing receipt-backed transaction owns migration for both runtimes with the React pack active.
Unchanged owned copies retire. Edited bytes or permissions remain and are reported; neighboring user skills survive.
Core delivers the replacement and its receipt entry. Repeating the transaction preserves that result.
`runtime-delivery.test.ts` exercises this behavior without a new migration mechanism.
Historical research and accepted decisions remain unchanged; this audit supersedes its former checklist recommendation.
