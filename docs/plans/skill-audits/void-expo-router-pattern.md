---
skill: void-expo-router-pattern
pack: harness-mobile
status: shipped
strategy: distill
audit_date: 2026-12-08
---

# Expo Router audit

P3.1b supersedes the June 2026 application tutorial. It retains navigation
judgment and delegates API syntax to Expo's guides. No app, route generator,
authentication implementation or consumer gate is added.

## Classification of the previous claims

| Previous group | Treatment | Owner, evidence and limit |
| --- | --- | --- |
| Next.js equivalence and prescribed Solaar tree | Reformulation removed | Expo Router owns its conventions. Shared naming does not prove equivalent lifecycle or APIs. |
| Root, tab and modal layouts; demo navigation/parameter code | Reformulation removed | Official SDK APIs own implementation. Group layouts by navigation/access needs rather than copying example screens. |
| Link always preferable; mixing React Navigation always conflicts | Blanket rules removed | Use the installed Router contract for supported composition. No unsupported universal prohibition remains. |
| Typed-route flag and centralized path constants | Official mechanism referenced | Real Expo CLI generation must precede application typecheck. No manual union or copied path list replaces it. Generation was not executed here. |
| Deep-link recipe and automatic platform behavior | Judgment retained, recipe removed | Decide incoming destination and return behavior; verify platform links in the real runtime. A route file does not configure domain association. |
| Modal as route versus local state | Judgment retained | Addressability, incoming links and history determine the choice. |
| Root redirect before mounting the navigator | Faulty implementation removed | Reading showed signed-out users could not mount the sign-in navigator. The [auth guide](https://docs.expo.dev/router/advanced/authentication/) keeps public access reachable. No browser reproduction was run. |
| Navigation guard as access protection | Boundary clarified | [Protected routes](https://docs.expo.dev/router/advanced/protected/) govern client navigation. The server/data boundary must authorize access. |
| Effects, render navigation and a universal layout guard | Reformulation removed | Follow the installed SDK's auth flow; no replacement guard implementation is shipped. |
| developmentClient required for Router | Factual correction | [SDK 58 Router reference](https://docs.expo.dev/versions/latest/sdk/router/) includes Expo Go. Native capabilities absent there need a development build. |
| Composition links to web grouping and accessibility | Forced equivalence removed | Configuration, build variants and shared state keep their respective owners; this reduction makes no platform-equivalence guarantee. |

## Evidence boundary

The preparation read Router **58.0.34** and CLI **58.1.23** metadata on the
mutable Expo sdk-58 branch. It installed no Router package and generated no
routes. Its config probes cannot establish Router compatibility or behavior.

[Typed-route documentation](https://docs.expo.dev/router/reference/typed-routes/)
revision 2026-02-28 describes CLI generation and remains labelled beta.
The auth guide revision 2026-09-14 applies to SDK 53 onward and points older
SDKs to their redirect guide. The protected-route guide was read at revision
2026-12-08. Latest references are research context, not a consumer version pin.
Exact URLs and adaptation rationale live in the adjacent `.source`.

The retained verification requests genuine generated types and application
journeys: signed-out public access, protected access, session restoration,
sign-out, relevant incoming links and back/dismiss behavior. These are consumer
proof obligations when behavior changes or lacks evidence, not tests claimed here.
A typed destination proves neither navigation success nor data authorization.

## Proportionate delivery

Deleting illustrative application code removes the need to maintain a demo app
just to prove this tutorial. Existing skill frontmatter, references and assembled
artifact checks cover this editorial delivery. No new dependency, word-presence
test or simulated router is introduced. No Expo Go, device, browser, navigation
or authentication test was run for P3.1b. P3.7/P6 own later consumer activation.
