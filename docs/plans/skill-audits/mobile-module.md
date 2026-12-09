# Mobile module reconciliation

Phase 3 correction, 2026-12-09. The injected module now routes decisions to the
four audited mobile skills. It no longer maintains a competing Expo tutorial.
This changes source guidance only; it activates nothing in a consumer project.

| Removed claim | Existing owner and reason |
| --- | --- |
| Latest LTS, managed/eject mandate | `void-expo-config-plugins` reads resolved versions and preserves generated or directly maintained native projects. |
| Router mirrors Next.js; prescribed app tree | `void-expo-router-pattern` rejects inferred equivalence and chooses navigation from the actual application. |
| Never app.json | `void-expo-config-plugins` prefers static config unless computation is needed and describes static/dynamic composition. |
| Every dependency needs a plugin; missing Expo capability needs a custom module | The config skill first selects a compatible library and distinguishes configuration from native behavior. |
| Tappable guarantees web/native sizing | The updated React module explicitly supplies no component implementation. Native primitives and units retain their platform owners. |
| Every screen must wrap SafeAreaView | Expo's safe-area guide supports component and inset approaches; navigator handling must be considered. Actual inset protection remains. |
| Production update command | `void-ota-update-strategy` owns observed channel mapping, binary compatibility and release authorization. No default destination is safe to infer. |
| app/_runtime-version.ts owns runtime compatibility | The OTA skill and Expo runtime configuration own this decision; the module's invented route file had no implementation. |
| Mobile automatically calls the web Server Actions | `void-server-action` is scoped to React/Next.js transport. Shared schemas alone provide no mobile transport or authorization. The project API contract owns that integration. |

## Evidence and retained protection

The four skills, their adjacent `.source` files and their existing audit notes were
read at base `ac86bad3bbe08b8427faa393cb41f7f173f26a7a`. Their earlier package
probes were not rerun and are not claimed as new evidence. The React module and
Server Action skill confirm the component and transport boundaries above.

Official interface references read on 2026-12-09:

- [Expo safe areas](https://docs.expo.dev/develop/user-interface/safe-areas/), revision
  2026-11-30: actual insets, component/hook alternatives and navigator handling.
- [React Native accessibility](https://reactnative.dev/docs/accessibility), 0.88,
  updated 2026-10-27: platform-specific APIs and VoiceOver/TalkBack verification.
- [Apple buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
  and [Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps):
  native targets retain the 44×44 pt iOS and 48×48 dp Android baseline, with explicit units.

These mutable references guide ownership; they do not pin a consumer SDK.
Safe areas, usable native targets, labels, roles, focus order and text scaling
remain explicit. Web DOM/Radix and CSS-pixel checks do not certify native behavior.

Only the module and its derived delivery change. Existing assembly and reference
checks verify this editorial delivery. No new prose-presence test, dependency,
application implementation or consumer gate is added. No consumer build, device,
navigation, accessibility or OTA publication was executed. Those proofs remain
with the real application's changed behavior and its authorized release owner.
