# Mobile conventions (`@voidcorp/pack-mobile`)

This pack guides Expo and React Native projects. Read the project's resolved SDK
and library versions; preserve its native-project ownership and architecture.
The pack supplies guidance, not native components, libraries or automatic checks.

## Decision owners

- `void-expo-config-plugins` owns native-project ownership, static/dynamic config,
  compatible libraries and the choice between plugins and native modules.
- `void-expo-router-pattern` owns navigation when the app uses Expo Router.
  Follow its SDK conventions, not an assumed Next.js-equivalent application tree.
- `void-eas-build-profile` owns build variants, environments and distribution.
  Its offline configuration check does not prove a native build.
- `void-ota-update-strategy` owns runtime compatibility, isolated previews,
  authorized publication and recovery. No production destination is implied.

## Native interface

Follow the installed SDK's [safe-area guidance](https://docs.expo.dev/develop/user-interface/safe-areas/)
for content around system bars, cutouts and navigation. Use actual insets rather
than hard-coded notch padding; account for what the navigator already handles.

Use the project's native primitives and design tokens. Keep touch targets at least
44×44 pt on iOS and 48×48 dp on Android, following [Apple](https://developer.apple.com/design/human-interface-guidelines/buttons)
and [Android](https://developer.android.com/guide/topics/ui/accessibility/apps) guidance.
Verify labels, roles, focus order and text scaling with the supported platforms'
accessibility tools, including VoiceOver and TalkBack. The installed
[React Native accessibility APIs](https://reactnative.dev/docs/accessibility) own implementation.

`void-accessibility` owns the shared accessibility intent and web checks;
`void-frontend-design` owns layout and visual choices. DOM/Radix primitives,
CSS pixel targets and web checks do not certify a native interface.

## Shared application boundaries

Compose with `harness-react` for presentation, forms and state decisions where applicable.
It supplies no cross-platform `Tappable` or other component implementation.
Keep data access behind the project's supported mobile API and server authorization.
`void-api-and-interface-design` owns that interface contract. Shared schemas do not
establish a transport; use Server Actions only with explicit framework support
and integration evidence for the actual mobile client.
