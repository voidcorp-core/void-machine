---
skill: package-extraction
pack: harness-monorepo
status: shipped
strategy: native
target_loc: 200
audit_date: 2026-06-01
---

# Audit: harness-monorepo:package-extraction

**Need.** "Extract into a package" is the most common premature optimization in monorepos. Without a gate, devs extract speculatively → boundary thrashing, wrong abstraction, hairball deps. The 3-question gate forces honesty before the boundary cost is paid.

**Wins.** Explicit "NOT to extract" examples (single-app helpers, type-only sharing) catch 80% of the bad-faith extraction cases. Reverse-extract section legitimizes undoing a wrong call.

**Loses to.** Already-extracted code (use `harness-monorepo:service-package` to create properly; this skill is the decision gate, not the implementation).

**Composes with.** `harness-monorepo:service-package` (the implementation once decision is YES). `harness-monorepo:decide` (extractions are ADR-worthy). `harness-monorepo:dependency-direction` (extracted packages must respect direction).

**Why not in core.** The 3-question gate is monorepo-specific. Single-app code reorganization doesn't have the same trade-off.


## P3.2b consolidation, 2026-12-09

The approved harness 9 unit retains `void-package-extraction` and absorbs the
useful judgment of `void-service-package`. The original audit above records the
former design; its thresholds and separate creation workflow are no longer active.
No invocation count or absence-of-use inference supports this retirement.

The comparison groups responsibilities, rather than counting repeated lines:

| Former service-package responsibility | Current owner | Disposition |
| --- | --- | --- |
| Package responsibility and current consumers | void-package-extraction | Same boundary decision; preserve together with actual coordination and reversal cost |
| Delimiting what consumers may import | void-package-extraction for boundary choice; void-api-and-interface-design for contract design | Keep public contract judgment, delegate API design |
| Ports, adapters and dependency direction | void-hexagonal-architecture; void-dependency-direction for workspace imports | Remove the repeated tutorial |
| Pure helpers and domain language | void-functional; void-domain-driven-design | Remove fixed filenames and repeated rules |
| Behavior and test organization | void-tdd; void-testing | Remove five source files plus five paired tests |
| Export/build configuration | Existing manifests, compiler and task runner | Preserve source-versus-compiled choice; remove universal source export template |

Using these six equal responsibility groups, two overlap extraction judgment
(about one third), and four belong to core standards or existing tools. This is
an editorial estimate, not a token ratio or measured runtime usage. After those
owners are respected, no separate package-creation workflow remains. The rejected
scaffold generator stays rejected; the preserved service audit explains why.

The survivor retains creation, extraction, extension and reversal triggers.
Current consumers, ownership, public API and real boundary cost replace the
80 percent claim, thirty-minute cutoff and six-month reversal rule. A single
consumer can still justify an independently owned or published contract.

The adjacent injected module now routes to the same owners. It no longer asserts
Turborepo adoption, mandatory tiers, five-file services, obsolete hook coverage
or an absolute emoji ban. No new topology replaces the removed one.

Both retired names point directly to the survivor in the existing register.
Runtime delivery tests retain pack-monorepo and exercise both adapters: intact
receipt-owned copies disappear, content edits remain and are reported, project
neighbors remain, and the survivor is delivered. A mode-only edit is also checked
on POSIX. Repetition relinquishes retired ownership while preserving those files.
SHA and mode still govern deletion; no new cleanup engine or force behavior is added.
These source changes do not migrate an installed consumer.
