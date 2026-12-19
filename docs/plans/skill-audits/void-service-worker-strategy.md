---
skill: void-service-worker-strategy
pack: harness-pwa
status: shipped
strategy: distill
audit_date: 2026-12-09
---

# Audit: void-service-worker-strategy

The skill retains freshness, privacy, cache ownership and safe update decisions.
Installed library types, plugins and real deployment tests own executable configuration.

| Removed guidance | Better owner or evidence |
| --- | --- |
| Universal route table and canonical Serwist sketch | Actual data sensitivity and installed strategy/expiration options |
| Cache lifetime comments without enforcement | Library expiration plugin and observed cache results |
| Version suffix on every cache and origin-wide deletion | Precache revisions and application-owned runtime cache namespaces |
| Refresh activates; aggressive takeover as default | Actual waiting/active lifecycle, compatible clients and preserved user work |
| Workers cannot handle mutations | Request replay differs from Cache API storage and durable server deduplication |
| Manifest declares SW scope; SW required for every install prompt | Separate registration and installation browser contracts |

## Evidence and limits

Preparation inspected Serwist 9.5.12 and the old examples. No worker or cache journey ran.
The inspected defaults for `skipWaiting` and `clientsClaim` were false.
The old expiration comments set no limits; broad cleanup could delete another application's caches.
Personalized HTML and `/me` caching require explicit account isolation.
These findings justify using existing tools, not adding a new PWA framework or upgrading consumers.

When behavior changes, observe the real worker, network and storage across two versions and account changes.
Retain a third-party cache witness to verify bounded cleanup. Preserve current work before activation.
A page's offline toggle does not establish worker connectivity; control the test server and observe requests.
No executed behavioral proof is claimed for this editorial adoption. URLs and version context are in `.source`.

## History

The June 2026 audit favored a route strategy table, versioned cache names and a Serwist configuration.
It provided no external source table. Its universal recipes are superseded by the versioned contracts above.
Resource and activation judgment remain PWA-specific; `void-security` and `void-async-safety` retain their existing responsibilities.
