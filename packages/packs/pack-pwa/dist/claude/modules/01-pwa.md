# Progressive Web App (`@voidcorp/pack-pwa`)

Use the supported browsers, deployment path and user workflow to choose PWA behavior.
Keep the project's framework and persistence tools; verify their installed versions before configuration.
For Expo and React Native, use `@voidcorp/pack-mobile`.

1. **Manifest**: keep one authoritative served resource, static or generated.
   `void-manifest-checklist` owns identity, launch URL, scope and platform-specific icons.
   Use framework types and the browser parser; check installation separately.
2. **Installation**: offer a useful, accessible control for the capability actually available.
   `void-install-prompt-ux` owns timing, user gesture, single-use events, refusal and fallback help.
   Product timing does not control browser eligibility or event delivery.
3. **Offline writes**: queue only workflows that require offline capture.
   Reuse the project's queue; `void-offline-first-mutation` owns local confirmation, recovery,
   account ownership and visible outcomes. `void-async-safety` owns bounded retries and server idempotence.
   The product chooses conflict resolution and acceptable loss.
4. **Service worker**: choose freshness, expiration and cache ownership per resource.
   `void-service-worker-strategy` owns account isolation and activation that preserves current work.
   Validate the real worker and deployment artifact with the existing application tools.

A parsed manifest, simulated install event or offline page alone does not prove installation,
worker behavior or successful synchronization. Keep each proof tied to the behavior observed.
