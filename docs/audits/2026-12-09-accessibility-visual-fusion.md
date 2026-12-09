# Accessibility and visual review fusion

P4.4 transfers accessibility-specialist v1 into visual-craft-director v5.
The catalogue contains 16 agents: 14 YAML contracts and two authored Markdown agents.

| Responsibility | Surviving owner | Evidence boundary |
|---|---|---|
| Accessible preparation | visual-craft-director before implementation | Requirements and planned states; no unbuilt UI certification |
| Semantics, names, keyboard, focus | visual-craft-director after implementation | Current interaction and assistive evidence |
| Contrast, targets, errors, updates, motion | visual-craft-director after implementation | Applicable WCAG outcomes; static scans alone insufficient |
| Hierarchy, responsive states, distinctiveness | visual-craft-director after implementation | Current captures and behavioral evidence |
| Product flow and design brief | experience-designer | Remains distinct from independent review |
| Browser execution and captures | void-qa | Reviewer stays read-only and never drives the browser |
| Accessible document artifacts | PDF owner plus assigned accessibility review | Document evidence; no unrelated browser/viewport prerequisite |

Overlap was partial after construction and weak before construction. Generic visual
accessibility wording did not retain the former role's explicit interaction obligations.
One contract now owns those outcomes without adding a panel, framework or score gate.
Rendered-UI non-applicability excludes only visual review. It cannot grant an accessible pass.
The independent post-build context remains distinct from builder and pre-build designer.

Version 5 changes stages and selection, including UI profiles during preparation.
Version 4 is retained byte-for-byte as a test fixture. Archives v2/v3 and their migration
remain unchanged. No alias, generic migration or historical completion rewrite is added.
Receipt ownership still governs retirement: intact files removed, modified/unowned files
preserved, and interrupted transactions restored exactly by the existing installer.

Deterministic tests cover routing, dispatch, version rejection, projections and delivery.
Native scenarios and their separate oracle live in the existing visual-applicability fixtures.
They are prepared inputs, not observed results, installed-role certification or phase 5 ablation.
The coordinator records fresh invocations and independent review separately.
