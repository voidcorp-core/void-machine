---
name: void-dependency-direction
description: Judge workspace imports against project boundaries and public exports. Use when adding cross-package dependencies or investigating undeclared or private imports.
---

# dependency-direction

The consuming package's manifest declares dependencies. The project's architecture
decides which directions belong. Use the actual public exports, including legitimate
subpaths; a TypeScript alias changes resolution, not architectural permission.
Type imports create dependencies too.

When a dependency violates an accepted boundary, `void-hexagonal-architecture`
owns the port and adapter decision. `void-package-extraction` owns the cost of
creating or changing a package boundary. A lasting structural exception follows
`void-decide`. No universal topology through `@repo/core` is imposed.

## What the controls prove

The project's linter owns undeclared dependency checks. In void-machine, Biome
`noUndeclaredDependencies` uses the nearest manifest and permits declared
peer/dev/optional dependencies. It ignores relative imports, protocol imports and
some aliases; it does not prove resolved architecture boundaries.

The repository also runs dependency-cruiser after a real build. Its explicit
configuration checks approved directions, selected public API boundaries and
unresolved imports. Its source traversal and compiled export resolution remain
distinct; it does not prove all runtime cycles, calculated imports or export
conditions. See `docs/ARCHITECTURE.md`, “Standard package-boundary check”, when
working on void-machine itself.

This pack installs neither control into consumers. Use their existing tools and
verify the actual roots, aliases, export conditions and build prerequisites before
claiming coverage. Missing coverage remains a stated validation limit. It does not
create a general host prohibition.

Official references: [Biome dependency rule](https://biomejs.dev/linter/rules/no-undeclared-dependencies/)
and [dependency-cruiser rules](https://github.com/sverweij/dependency-cruiser/blob/v18.9.0/doc/rules-reference.md).
