---
name: void-tdd
description: Use before writing or changing production behavior or its tests. Picks strict/souple/exploratory mode; strict requires a failing test first. Also how to write a meaningful test with faithful boundaries.
---

# tdd

TDD is an engineering practice proved by observed test results. This skill owns *when* a test is
written, *that* it fails first, and *what* makes it worth having. **Attribution**: see `.source`.

References, read when useful:

- `references/stack-glue.md`: test commands from `.void/config.json`, file conventions, schema
  contracts, frontend behavior, DB and Server Action mocking. Before the first run in a project.
- `references/test-technique.md`: server/client import boundaries, release E2E on the shipped
  artifact, snapshots, test output. When the change touches one of them.
- `references/rationalizations.md`: excuses for skipping test-first, and recorded gotchas.
  When anyone argues for an exception, or a guard blocks a write.

## Modes

| Mode | When | Posture |
|---|---|---|
| **strict** | New production behavior, hotfix on a paying surface, behavior-changing refactor, DB integration with business invariants | Iron Law, observed RED/GREEN, risk coverage, mutation only when required or justified |
| **souple** | Glue tested at a higher level, framework wiring, config | RED-GREEN-REFACTOR, project coverage thresholds |
| **exploratory** | Documented spike or throwaway POC | No TDD obligation; header declares throwaway status and a deletion date. Surviving code goes strict before prod. |

Without a marker, resolve from `.void/config.json`: `paths.business` is strict, `paths.spikes`
exploratory, a `paths.serverActions` handler souple over a strict service; otherwise souple for
wiring, strict for new behavior. Override with a prompt marker, `// tdd-mode: strict`, or
`{ "modes": { "tdd": "strict" } }`.

## Iron Law (strict)

```
ZERO LINE OF PRODUCTION CODE WITHOUT A FAILING TEST THAT REQUESTED IT.
```

No exception without the human's explicit permission. Code written before its test: stop, say
so, reproduce the behavior against the unchanged base. Never fabricate test chronology.

## Cycle

```
strict:      RED → verify RED → GREEN → verify GREEN → [MUTATE → kill survivors] → REFACTOR
souple:      RED → GREEN → REFACTOR (if it has value)
exploratory: code → does the demo prove the idea? → strict before merge, or delete
```

- **RED**: one behavior, named, real code. Assert the observable outcome; calls or counts only
  when they are the boundary effect (bounded retries, no duplicate payment). Write it so a
  mutant on boundaries, booleans, equality or side effects could not survive.
- **Verify RED** (strict): it fails, with the expected message, because the behavior is missing.
- **GREEN**: the minimal code; no speculative option, no refactor.
- **Verify GREEN**: the suite passes; no unhandled error, leaked resource or sensitive output.
- **MUTATE**: only when required, asked, or critical behavior leaves doubt, with a configured
  runner. A clear survivor gets a test; an ambiguous one goes to the user.
- **REFACTOR**: what keeps the changed code clear. `void-refactor` owns behavior-preserving work.

A bug fix starts with a failing test that reproduces it; `void-debug` owns the root cause.

## Evidence (strict)

Observe a failing test before changing production behavior. Keep the RED command and result
from before the implementation, why it failed, then the GREEN command and result: the real
runner output, not a checklist. Bind them to the tested source state, so a later change
invalidates the affected proof. A coverage declaration or a sibling test file is not RED
evidence. Missing evidence is unknown, never reconstructed from memory. Separate
RED and GREEN commits are not required; keep commits logical and bisectable.

The project's configured coverage thresholds remain binding; never lower them to get green.
Cover the changed invariants, error paths and boundaries. Cite a real higher-level proof rather
than duplicate it. A safety-critical gap still blocks.

## A test worth having

- **Observable behavior.** Assert what a user or consumer observes, through the real decision
  and authorization code. Never assert private sequences that can change without behavior.
- **Faithful boundaries.** Real collaborators where practical; double external infrastructure
  at the lowest faithful boundary, preserving its contract: an in-memory adapter of the port's
  exact shape (nullable infrastructure). Verify important integration contracts against the
  real system. Never mock away a business decision or prove production SQL on an incompatible
  substitute.
- **UI.** Accessible roles and labels, the real input contract (keyboard, pointer, touch), and
  the applicable loading, empty, error, success and partial states.
- **Readable and isolated.** Scenario data near the assertion; fresh state per test. Build
  control characters in fixtures from their code point, never type them raw.
- **Composition.** Units for decisions, integration for seams, E2E for critical journeys, by
  risk and cost. A focused run is not evidence for the whole suite; run the project's
  focused/skipped-test validation before accepting evidence.

No retry, quarantine, skip or assertion-timeout inflation is a flake fix.

## Red flags (strict)

Stop and restore test-first, without destroying unrelated work, on: code before the test; a test
that passes immediately; a failure you cannot explain; tests "later"; "I tested it manually";
mocking everything to pass; `as any` to avoid modeling. A test that is hard to write is a design
that is hard to use.
