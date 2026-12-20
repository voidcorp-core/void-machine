---
name: void-devex-audit
description: Audit an existing API, CLI, SDK or docs journey. Measured time to first success, the agent-ready error contract, docs checked against the code, concrete findings and a scoped refine.
---

# Developer experience audit

Audit an existing API, CLI, SDK or documentation journey against its intended users and agreed
objectives. `void-plan-review` critiques promises before implementation;
`void-api-and-interface-design` owns contract design. **Attribution**: see `.source`.

## Observe the journey

Walk from setup to a working useful example. Record actual steps, elapsed time, environment and
friction. Distinguish observed, partially exercised and inferred conclusions. A missing runtime or
browser limits that part of the audit; never invent measurements or universal adoption percentages.
Compare with the agreed objective and previous measured evidence where available. Ten minutes or
any other universal time threshold is not automatically a blocker.

Inspect the affected dimensions:

- Getting started: install, authentication, realistic working example and recovery from mistakes.
- API/CLI/SDK: understandable names, defaults, useful overrides and progressive disclosure.
- Errors: trigger relevant bad-input, missing-argument and unauthorized paths on a local or disposable
  surface, and check each against the agent-ready error contract below.
- Documentation: findability, runnable examples and compatibility with the installed version.
- Upgrades: compatibility, release notes, migration guidance and deprecation behavior.
- Development environment: types, editor support, noninteractive CI and supported platforms.

- Agents: the tool runs non-interactively by default, offers structured output such as `--json`,
  and layers `--help` from summary to detail.

Do not trigger errors against production tenants or shared data. Browser-based evidence uses the
available authorized browser path; state exactly what could not be exercised.

## Agent-ready error contract

An agent often meets an error first, unattended. Each error must let it repair the problem or
escalate precisely without reading the source:

1. What failed, in the user's terms.
2. The fix, or the safe next command.
3. Recovery: what already happened, and whether a retry is safe.
4. A stable code an agent can match.
5. Context: the input, file or resource concerned.
6. A trace or log reference when the failure is on the server.
7. Redaction: no secret, token or personal data.
8. Channel: a CLI exits non-zero and writes to stderr; an HTTP API returns an error status with an
   RFC 9457 problem body. A failure never reports success, and no prompt blocks a run without a
   terminal.

A leaked secret, a failure reported as success, an unsafe fix or a blocking prompt is always a
blocking finding.

## Documentation checks

Docs stay true to the code only when CI checks them. Report each missing check as a finding; the
project picks the tool:

1. Every code example compiles or type-checks against the current source.
2. Every public export has a reference entry, and every entry names a public export.
3. Every internal link and anchor resolves; a moved page keeps a redirect.

Each mode of use has a quick start that ends in working code. Each fact has one home; other pages
link to it.

## Findings and refinement

Report concrete defects, journey consequences, commands or evidence and limitations. Distinguish
blocking violations of accepted requirements from optional improvements. No mandatory rating,
scorecard, competitive rank or gap-to-ten loop applies. Compare planned outcomes with observed
behavior, not subjective plan-versus-live ratings.

Make scoped fixes in the agreed area: quickstart, errors, docs, upgrade or types. Retain meaningful
behavioral and integration proofs and independent review where applicable. Do not redesign the
contract or expand scope merely to improve an audit score. `void-frontend-design` owns visual craft;
`void-qa` supplies live interaction evidence when needed.
