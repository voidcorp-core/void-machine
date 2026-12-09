---
skill: void-manifest-checklist
pack: harness-pwa
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-manifest-checklist

The skill retains application identity, intended launch, navigation scope and icon design decisions.
The served resource and target browser own interpretation. Framework types check generated input, not HTTP output.

| Removed guidance | Better owner or evidence |
| --- | --- |
| Full manifest template and mandatory optional members | W3C member semantics, existing framework type and supported platform criteria |
| Four separate icons, forced extension and blanket relative/query URL bans | Actual response, decoded icons and native URL/member interpretation |
| Lighthouse PWA score 100 | Retired in Lighthouse 12; inspect the served manifest and target browser diagnostics |
| Manifest scope as SW scope; SW as universal install prerequisite | Separate browser contracts and the installation/worker skills |

## Evidence and limits

The existing probe used Chrome for Testing 159.0.8154.59 with CDP protocol 1.3.
The positive served manifest preserved standalone display and its launch query.
Unknown display produced a noncritical diagnostic; truncated JSON produced a critical diagnostic.
The initial assertion expected `standalone`, but CDP returned `kStandalone`.
The corrected verifier passed against the same three saved responses, without a browser rerun.

This experimental Chromium API is not a universal gate. Parsing does not establish installation,
icon usability, offline behavior, Safari support or complete W3C conformance.
No browser probe was repeated for this editorial adoption.
The local preparation evidence is `.void/machine/p3-pwa-tool-probes/REPORT.md` in the integration worktree.
Sources and dated drafts are listed in the skill's `.source`; they do not prescribe a consumer upgrade.

## History

The June 2026 native audit praised a concrete template and optional-field checklist.
Those examples are superseded because browser contracts and native diagnostics cover the deterministic parts more accurately.
The PWA-specific judgment remains. This change uses no absence-of-use inference.
