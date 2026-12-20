---
name: void-devex-audit
description: Audit the DX of an existing API, CLI, SDK or docs journey. Measured TTHW, the agent-ready error contract, docs checked against the code, concrete findings, scoped refine.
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
- Agents: a CLI never waits for a terminal it lacks and names a non-interactive alternative such
  as `--yes`; it offers structured output such as `--json` and layers `--help`.

Do not trigger errors against production tenants or shared data. Browser-based evidence uses the
available authorized browser path; state exactly what could not be exercised.

## Agent-ready error contract

An agent often meets an error first, unattended. Each triggered error must let it repair the
problem or escalate precisely without reading the source:

1. What: the operation that failed and the values that caused it.
2. Fix: an exact command, flag or edit, or the precise thing a human must provide. A fix that
   bypasses a consent or safety boundary does not count.
3. Recovery: retry, fix first or ask a human; side effects none, partial, complete or unknown;
   a retry bound, then escalate. An unknown outcome names how to check it (a status command, an
   idempotency key) before any retry.
4. Code: a stable code an agent can match, with a documentation anchor.
5. Context: versions, the config in effect, environment variable names (never values) and the
   underlying error, not swallowed.
6. Trace, for unexpected failures only: a local tool prints a compact trace or the path of a file
   holding it; a remote service returns a correlation id and keeps internals in its logs.
7. Redaction: no secret, token, credential-bearing URL or personal data, in traces and nested
   causes too.
8. Channel: the surface's native failure signal carries these fields, and a failure never reads
   as success. A CLI exits non-zero (stderr by default, or its documented structured output); an
   HTTP API uses its documented error format, such as an error status with an RFC 9457 body or a
   GraphQL `errors` field; a library or SDK raises a typed error carrying the code and never exits
   the host process.

A usage error rejected before any work needs what, fix, code, redaction and channel; recovery,
context and trace apply to environment, dependency, partial-work and unexpected failures. A
leaked secret, a failure reported as success, an unsafe fix, or a run that hangs or fails for
lack of a terminal without naming a non-interactive alternative is always a blocking finding. A
confirmation prompt that guards a destructive action is not one when a flag can supply it.

## Documentation checks

Docs stay true to the code only when CI checks them and fails the build. Report each missing
check as a finding; the project picks the tool:

1. Every code example compiles, type-checks or runs against the current source.
2. Every public export, CLI option and environment variable has a reference entry, and every
   entry names one that exists.
3. Every internal link and anchor resolves; a moved page or renamed anchor keeps a redirect or
   alias.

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
