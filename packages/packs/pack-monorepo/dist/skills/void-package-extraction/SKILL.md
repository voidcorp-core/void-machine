---
name: void-package-extraction
description: Judge whether to create, extract, extend or fold back a workspace package from its ownership, current consumers, public API and boundary cost.
---

# package-extraction

A package earns its boundary through a coherent responsibility and a useful public
contract. Identify what it owns, what it exposes and which current consumers need
it. A shared implementation is useful when those consumers need the same behavior
and should change together; similar code alone does not establish that need.
A grab-bag package (`@repo/utils`, `@repo/hooks`, `@repo/types`) has no coherent
responsibility: return each part to the owner that uses it.

Compare the cost of keeping code local with the cost of the boundary: coordinated
changes, dependency constraints, compilation, tests and release compatibility.
A single consumer can justify an independent ownership or publication boundary.
Several consumers can still need separate implementations. Neither a consumer
count nor elapsed time decides extraction or reversal.

Keep the code local when the proposed API mostly leaks one application's details.
For an existing package, reconsider the boundary when its ownership or consumers
change. Folding it back is useful when it removes real coordination cost without
losing an independent contract. Record lasting structural choices and alternatives
through `void-decide`.

## Contract and owners

- `void-domain-driven-design` owns domain cohesion and language;
  `void-api-and-interface-design` owns the public API.
- `void-hexagonal-architecture` owns domain ports and adapter composition;
  `void-functional` owns pure logic. A package does not require five source files
  or a matching test file for each one.
- `void-dependency-direction` owns workspace imports. Existing manifests and
  consumers determine whether exports expose TypeScript source or compiled files.
  Source exports require a consumer that can process them; compiled exports require
  their own build artifacts. Turbo orchestrates tasks; it does not compile code.
- `void-tdd` and `void-testing` own behavioral proof. Verify the public contract from
  its actual consumers, including the selected source or compiled export path.

A manifest or dependency graph can check declared or resolved imports. Neither
can decide whether a package owns the right concept or repays its boundary cost.
