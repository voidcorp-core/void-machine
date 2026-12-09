---
skill: testing-server-modules
pack: harness-server
status: shipped
strategy: native
target_loc: 90
audit_date: 2026-06-19
auditor: Folpe + Claude Opus 4.8
---

# Skill audit: `harness-server:testing-server-modules`

## Need

Issue #17 cluster B / B3. A consumer project's Vitest run crashed on import of any module whose chain reached `server-only` — the package throws at import time outside an RSC graph, which is exactly when a unit test runs. The harness had no guidance for this extremely common Next.js/RSC testing gotcha, so each consumer rediscovered it the hard way (and some worked around it by not testing server modules at all).

## Wins

- Names the real cause (an import-time tripwire, not a normal dependency) so the fix (an empty stub, not a mock) is obvious.
- One shared `vitest.base` alias, not per-file — composes with the monorepo's shared config story.
- The load-bearing distinction: the alias is **test-only**; it must NOT become a way to import server code from client code. The skill refuses to let a test convenience erode the build-time boundary — that framing is the voidcorp-authored value, not in the upstream docs.

## Loses to / out of scope

- Integration/e2e runners that execute in the real runtime — explicitly excluded (the tripwire is meaningful there).
- It does not teach how to architect server/client splits (that is `hexagonal-architecture` / `harness-server:server-action`); it only unblocks testing the modules that already exist.

## Boundaries (no >30% overlap)

- `harness:testing` — how to write a good test (behavior, factories, pristine output). This skill is purely the `server-only` import gotcha + the alias config. No overlap with test *quality*.
- `harness-server:env-validation` — server/edge import-chain discipline for env vars. Adjacent (both about server import chains) but distinct subject (env schema vs test config). Cross-referenced, not duplicated.

## Verification

- [x] SKILL.md ≤ 400 LOC, description ≤ 200 chars, name == folder.
- [x] `.source` present (Next.js + Vitest docs + the consumer-project friction).
- [x] Anti-rules + final rule present.
- [ ] Decision-matrix row added if/when the matrix tracks pack-server testing skills.


## 2026-12-09 — P3.6c consolidation into core testing

Current disposition: removed from pack-server; `void-testing` owns the retained guidance.
The original audit above is historical. Its claim of no overlap and its blanket shared
alias recommendation are superseded. Consumer issue #17 B3 remains the original provenance.

Estimated overlap is 60–75% by responsibility groups, not measured text similarity or non-use.
Faithful doubles, isolated logic and separate real-boundary proof already belong to core testing.
The residual technique is conditional Vitest configuration; no standalone workflow is needed.

| Responsibility | Owner and retained limit |
| --- | --- |
| Faithful tests and runtime-independent logic | `void-testing`; preserve actual decision code |
| Alias resolution | Existing Vitest config and installed documentation; only the failing marker and test project |
| Marker conditions | React RFC 227; server-only and client-only do not throw under the same condition |
| Framework isolation | Actual consumer build without test aliases; forbidden import rejected, valid import accepted |
| Retirement | Existing receipt-backed installer; registry is vocabulary, not ownership or native routing |

Both `testing-server-modules` and `void-testing-server-modules` point directly to `void-testing`.
The delivery table covers active pack-server on Claude/Codex: intact copy removed; changed
content or mode preserved and reported; neighbors, checkpoint, surviving skills and replacement
receipt preserved; repeat installation stable. Existing jobs/webhooks, Drizzle, React and
monorepo cases remain in that table. No new runtime deletion mechanism is introduced.

Sources and versions are recorded in the [core source](../../../packages/core/src/skills/void-testing/.source).
Vitest does not alias require calls, and externalized dependencies have resolution limits.
Next.js owns its marker errors internally; an empty test module is not evidence of that build.
No SDK, Next application, marker package or new framework probe was installed for this unit.
Existing harness evidence is not a consumer build. Historical accepted plans and ADRs remain unchanged.
