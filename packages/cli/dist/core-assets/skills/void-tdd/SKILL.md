---
name: void-tdd
description: Use before writing or changing production behavior (feature, bugfix, behavior-changing refactor). Picks strict/souple/exploratory; strict requires a failing test first. Test technique is void-testing.
---

# tdd — voidcorp craftsman edition

TDD is an engineering practice proved by observed test results. This skill owns *when* a test is
written and *that* it fails first. How to write a good test is the `void-testing` skill.

**Attribution**: see `.source` in this directory.

## Files in this skill

- `references/stack-glue.md`: test commands from `.void/config.json`, file conventions, schema
  contracts, frontend behavior (strict), DB and Server Action mocking. Read it before the first
  test run in a project, or when the change touches a schema or a UI.
- `references/rationalizations.md`: the usual excuses for skipping test-first, with answers, and
  what to do when a test is hard to write. Read it when anyone argues for an exception.

---

## Modes

Choose the mode from the actual behavior and project configuration. Ask only when a material
trade-off needs the user.

| Mode | When | Posture |
|---|---|---|
| **strict** | New behavior on production code, hotfix on a paying surface, refactor that changes observable behavior, DB integration that affects business invariants | Iron Law + observed RED/GREEN evidence + behavior/risk coverage + mutation testing when required or justified |
| **souple** | Integration glue tested at a higher level (E2E + handler covers the chain), framework wiring, config | RED-GREEN-REFACTOR, project coverage thresholds, no mutation gate |
| **exploratory** | Documented spike, throwaway POC, scripts marked as such | No TDD obligation. The file declares throwaway status and a deletion date in a header comment. Code that survives the spike moves to strict before merging to prod. |

Without an explicit marker, resolve from `.void/config.json` paths:

- `<config.paths.business>`, outside `<config.paths.spikes>` and `docs/` → **strict**
- `<config.paths.spikes>`, draft folder, scaffolds → **exploratory**
- `<config.paths.serverActions>` whose pure logic lives in strictly tested `services/` → **souple**
  on the handler, **strict** on the service
- Otherwise → **souple** for wiring, **strict** for new behavior

The user overrides with a prompt marker ("in strict mode"), a header comment
(`// tdd-mode: strict`), or `.void/config.json` → `{ "modes": { "tdd": "strict" } }`.

## Iron Law (strict)

```
ZERO LINE OF PRODUCTION CODE WITHOUT A FAILING TEST THAT REQUESTED IT.
```

No exception without explicit permission from the human. If you wrote code before its test:
stop, say so, and reproduce the intended behavior against the unchanged base before continuing.
Preserve unrelated work. Never fabricate test chronology.

## Cycle

```
strict:      RED → verify RED → GREEN → verify GREEN → [MUTATE → kill survivors] → REFACTOR
souple:      RED → GREEN → REFACTOR (if it has value)
exploratory: code → does the demo prove the idea? → move to strict before merge, or delete
```

- **RED**: one behavior, a name that states it, real code. Assert the observable outcome,
  including calls or counts when they are the boundary effect (bounded retries, no duplicate
  payment). Before finalizing, scan the mutator rules (boundaries, boolean combinations,
  equality, arithmetic, array/string ops, optional chaining, side effects) so a mutant could
  not survive the test.
- **Verify RED** (strict: never skip): the test fails, the message is the one you expect, and it
  fails because the behavior is missing, not because of a typo or a wrong expected value.
- **GREEN**: the minimal code. No speculative option, no refactor during GREEN.
- **Verify GREEN**: the test and the rest of the suite pass; no unhandled error, leaked resource
  or sensitive output.
- **MUTATE**: only when the project requires it, the user asks, or critical behavior leaves real
  doubt about assertion strength, and only with a configured runner. A clear survivor gets a
  test; an ambiguous one (business judgment) goes to the user before patching.
- **REFACTOR**: only what keeps the changed code clear and correctly bounded. Stop once
  behavior, proofs and design hold. `void-refactor` owns behavior-preserving changes.

A bug fix starts with a failing test that reproduces the bug. `void-debug` owns the root cause.

## Evidence (strict)

Observe a failing test before changing production behavior. Keep the RED command and result
from before the implementation, why it failed, then the GREEN
command and result after it. Bind them to the tested source state so a later change invalidates
the affected proof. Record the real runner output, not a checklist. Missing evidence is unknown,
never reconstructed from memory.

Coverage: the project's configured coverage thresholds remain binding; never lower them to get green. Cover the
changed invariants, error paths and boundaries. Cite a real higher-level proof rather than
duplicate it. A safety-critical gap still blocks.

## Red flags (strict)

Stop, name the missing proof, and restore test-first without destroying unrelated work, when you
see: code before the test; a test that passes immediately; a failure you cannot explain; tests
"later"; "just this once"; "I tested it manually"; "keep it as reference"; sunk cost; "this
case is different"; mocking everything to pass; `as any` to avoid modeling. A test that is hard
to write is a design that is hard to use.

## Gotchas

- **A sibling test file or a coverage declaration is not RED evidence.** Agents repeatedly
  satisfied a file-layout check with a `tdd-cover` header or an existing test, with no failing
  run behind it. Only an observed failure before the change counts.
- **Do not route around a TDD guard.** When a guard blocked an export-only barrel, an agent
  pushed the edit through `sed` outside the traced tools, and a false
  `// tdd-mode: exploratory` was proposed as the escape. If a guard is wrong, report it through
  `void-learn`; exploratory never means "tested elsewhere".
- **Mutation testing needs a runner.** A rule once demanded mutation runs the project could not
  execute. `commands.mutation` declares capability, not an obligation; never install a tool or
  launch a campaign because this skill loaded. Report a required proof that could not run.
- **Separate RED and GREEN commits are not required.** Commit-by-phase was enforced as a ritual
  and produced noise. The requirement is an observed failing test; keep final commits logical
  and bisectable.
