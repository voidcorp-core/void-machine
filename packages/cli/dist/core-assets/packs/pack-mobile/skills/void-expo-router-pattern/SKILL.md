---
name: void-expo-router-pattern
description: Decide Expo Router navigation boundaries, public access, session restoration and incoming links. Use generated route types and real navigation tests; distinguish client routing from data authorization.
---

# Expo Router decisions

Use for an app already using Expo Router. Read its resolved Expo SDK and Router
versions. The official guides own file conventions and APIs; do not impose an
example application tree or infer compatibility from Next.js conventions.

## Choose route or local state

1. Use a route when a destination needs a shareable address, an incoming link or
   navigation history. Use local state for transient interaction without that need.
2. Group layouts by shared navigation and access requirements. Keep unrelated
   screen behavior out of the root layout; avoid a universal tabs/auth/modal tree.
3. Define the expected back action and dismissal destination for linked modals
   and nested screens, including when the app opens directly at that destination.

## Keep public navigation reachable

1. Separate session restoration from a confirmed signed-out state. Decide what
   appears while restoration runs and where an incoming link resumes afterward.
2. Keep sign-in and other public routes reachable while signed out. A root
   redirect must not replace the only navigator that can mount its destination.
3. Apply the installed SDK's [authentication guidance](https://docs.expo.dev/router/advanced/authentication/)
   at the appropriate route boundary. The current guide uses protected routes
   for SDK 53 onward and links the earlier redirect approach separately.
4. Enforce data access on the server or owning data boundary. [Protected routes](https://docs.expo.dev/router/advanced/protected/)
   control client navigation; they do not authorize API calls or protect secrets.

Expo Router [works in Expo Go](https://docs.expo.dev/versions/latest/sdk/router/).
A development build is needed for native capabilities absent from Expo Go, not
for routing alone. Use the runtime that can demonstrate the app's actual behavior.

## Use the SDK's checks, then test the journey

1. Follow [typed routes](https://docs.expo.dev/router/reference/typed-routes/) for
   the installed SDK. Ensure Expo CLI actually generates the project's route
   types and its compiler consumes them before claiming typecheck coverage.
2. Check a real valid destination and rejection of an unknown destination through
   those generated types. Do not replace them with a hand-written path union or
   simulated router. Type acceptance does not validate incoming values or access.
3. When navigation changes or lacks evidence, use the application's existing tests
   for signed-out public access, protected access, session restoration and sign-out.
   Include the relevant incoming link and back/dismiss behavior on supported targets.
4. Verify platform link configuration and the real incoming-link journey when
   those change. A file route alone does not establish Universal Links or App Links.
5. Report runtime, generated-type evidence, journeys exercised and remaining gaps.
   No route-generation or navigation proof follows from reading this skill.

This skill supplies no router, auth implementation, dependency or automatic gate.
`void-expo-config-plugins` owns native configuration; `void-eas-build-profile`
owns the build variant; `void-state-architecture` covers shared state decisions.
