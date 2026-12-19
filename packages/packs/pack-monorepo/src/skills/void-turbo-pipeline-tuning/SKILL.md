---
name: void-turbo-pipeline-tuning
description: Judge an existing Turborepo task graph, cache inputs and restored artifacts. Use when changing turbo.json or diagnosing slow builds and unexpected cache behavior.
---

# turbo-pipeline-tuning

Apply only where the project already uses Turbo. Read the installed version's
official reference before changing configuration. Match the task graph to actual
package exports and generated artifacts; `void-package-extraction` owns the
source-versus-compiled contract and `void-dependency-direction` owns imports.

## Graph and cache decisions

- `dependsOn` uses `^build` for dependency packages, `build` for the same package,
  and `package#task` for a named package. A bare `db:generate` stays local.
- Omitted `outputs` and `[]` both cache no files; logs remain cached when caching
  is enabled. Declare the files consumers need restored, including test reports
  or coverage when relevant.
- Setting `inputs` replaces defaults, including gitignore behavior.
  Preserve defaults with `$TURBO_DEFAULT$` when extending them.
- Turbo rejects dependencies on `persistent` tasks. `with` runs companions;
  application readiness still needs its own check.
- Disable caching for tasks whose external effects must execute. Remote caching
  earns its setup through measured repeated work and acceptable artifact exposure,
  not team-size or duration thresholds.

## Evidence

A dry run shows the selected graph, not successful compilation or restored files.
For the installed version, inspect `--dry=json`; `--summarize` records a real run's
hashes, inputs, outputs and durations. Diagnostic verbosity uses `--verbosity=2`
or `-vv`, not `--verbose` in the reference version below.

For a cache claim, observe an affected input invalidate the task and required
artifacts return after their removal in an isolated output directory. Explain
unmeasured behavior instead of inferring it from a cache-hit log. Do not install
Turbo merely to validate this guidance in a repository using another build tool.

Reference reviewed: Turbo 2.11.14 [configuration](https://github.com/vercel/turborepo/blob/v2.11.14/apps/docs/content/docs/reference/configuration.mdx)
and [run options](https://github.com/vercel/turborepo/blob/v2.11.14/apps/docs/content/docs/reference/run.mdx).
No Turbo execution or consumer-version compatibility is implied by that reading.
