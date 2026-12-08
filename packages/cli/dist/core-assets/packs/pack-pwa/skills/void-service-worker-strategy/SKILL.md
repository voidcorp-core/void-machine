---
name: void-service-worker-strategy
description: Choose service-worker caching, account isolation and update activation for the real deployment. Use the project library and verify cache ownership and existing-client behavior.
---

# service-worker-strategy

Use when changing a service worker's resource policy or update lifecycle. Identify the worker library and version already used by the project before configuring it.

Choose caching per actual resource and tolerated staleness. Public immutable assets, personalized documents and authenticated reads have different risks. Do not cache all HTML or account data by a broad route rule. HTTP Cache-Control alone does not configure the Cache API. Define cache isolation and removal on logout or account changes with `void-security`.

Use the library's real strategy, expiration and revision options. A comment about maximum age or entries does not enforce that limit. Keep cleanup within the application's owned namespace; never delete all unrelated caches on the origin.

Choose how a waiting worker becomes active while preserving current work. Refresh does not guarantee activation. skipWaiting and clientsClaim do not replace the already loaded application code. Immediate takeover is a product and compatibility choice, not a universal default.

Keep cached responses separate from queued mutations. A worker can replay POST requests; Cache API does not store those requests. Replay does not establish business idempotency or a delivery deadline. Compose with `void-offline-first-mutation` and `void-async-safety` for those contracts.

Types and the existing application build check configuration and bundle compatibility. When behavior changes, use the actual worker and deployment artifact to check cache/network results, account isolation, two worker versions and preservation of an unrelated cache. Control the test server rather than assuming a page's offline toggle proves worker connectivity.

Keep the supported deployment and browser limitations explicit. Do not install Serwist, Workbox or a PWA framework merely to maintain a skill example.

Source provenance and version limits: see `.source`.
