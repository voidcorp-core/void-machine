---
name: void-release
description: Make what ships reproducible and compatible. Build cache, build variants, native projects, over-the-air updates, rollout and recovery. Use when changing builds or updates.
---

# Release

What ships must be the build you tested, and an update must only reach builds that can run it.
Read the installed tool versions first; their official docs own syntax and defaults. Tool-specific
facts are in `references/stack-examples.md`.

## Build graph and cache

- Match the task graph to the artifacts packages actually export and generate.
- Declare every file a consumer needs restored, including reports when they matter. An empty or
  omitted output list caches no files.
- Setting cache inputs replaces the defaults; extend them explicitly when you mean to add.
- No task depends on a long-running task. Readiness of a running service needs its own check.
- Disable caching for a task whose external effect must run every time. Remote caching earns its
  setup through measured repeated work and acceptable artifact exposure.
- Give each cached task an output directory no other task writes.
- A dry run proves the selected graph, not a successful build or restored files. Prove a cache
  claim by changing an input and seeing the task run again, then removing an artifact and seeing
  it restored without the task running.

## Build variants

- Name the audiences, native variants and destinations first; a profile count is not a goal.
- Give variants distinct application identifiers when they must coexist on one device. Check
  backend, account and data isolation separately; signing does not isolate data.
- Set each variant's environment and update channel explicitly. A variant name binds neither.
- Treat committed and bundled configuration as public. A secret embedded in the app is not
  protected, whatever its visibility setting; keep build credentials in the build service's
  secret store.
- Choose version management and credential ownership for the real store flow, and verify signing
  and submission with their own tools.

## Native project ownership

- Establish whether native directories are generated or maintained by hand, and keep that choice.
- When they are generated, keep durable changes in configuration, plugins or modules; a hand edit
  is lost at the next generation. A clean regeneration deletes the native directories: it is never
  a harmless check.
- Prefer a compatible existing library for a capability; write native code only for the gap.
- Check each plugin's supported platform versions and how plugins combine before adding one.
- Check a claim at its level: resolved configuration proves the composed values, not that each
  plugin accepts its options or that plugins compose; introspection proves some native values; only
  the expected native output, a native build and a device prove behaviour.

## Over-the-air updates

- An update may change only code and assets the installed native build can run. A change to native
  modules, permissions, native resources or native configuration, including a configuration value
  or a plugin option, needs a new binary, released to its store users. An unchanged plugin list
  proves nothing.
- A matching runtime version selects builds; it does not prove the code is compatible. Reusing a
  runtime version after a native change lets a broken update through.
- Preview on a channel and a branch separate from production, with a release-like build of the
  target runtime. Never repoint production to test a branch: every compatible user would receive
  it. Publish each update with the environment values of the build it targets.
- Record the tested update, runtime, platforms, environment and destination. Exercise cold launch,
  cached launch and offline launch on the intended build, and check which update actually runs.
- Get the release owner's authorization before publishing, changing a channel mapping or promoting.
  Roll out gradually with an error threshold that stops the rollout.
- An update applied during a session reloads the app: preserve the user's work, explain the
  interruption, and never block launch on a network failure.
- Keep a known-good compatible update and a tested recovery path. Rolling back code does not undo
  persisted data migrations: check what the newer update wrote locally before restoring. Deleting
  an update does not remove it from devices that cached it.
- Publishing does not prove installation: a device can download now and apply at a later launch.

## Evidence

Report the versions, variants, runtimes, update ids and checks actually run. Label signing, device,
cloud-build and rollout behaviour that was not observed; a local build does not prove a cloud build.
