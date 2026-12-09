---
skill: client-vs-server-component
pack: harness-react
status: shipped
strategy: reduce
audit_date: 2026-12-09
---

# React component boundary judgment

Retain the RSC import/composition decision only where an actual framework supports it.
The initial 2026-06-01 native guidance confused imports with rendered parent/child relationships
and SSR with RSC. This revision replaces those claims and drops application skeletons,
90% server and 100 kB thresholds, and compulsory offline queues.

React's [use client contract](https://react.dev/reference/rsc/use-client) owns transitive client imports
and server-produced children. The [Next 16.5.0 boundary guide](https://github.com/vercel/next.js/blob/v16.5.0/docs/01-app/01-getting-started/05-server-and-client-components.mdx)
owns that framework's prerendering and server-only guard.
Research read React 19.3 documentation and exact Next sources on 2026-12-08.

The project's UI-layer convention remains distinct from React's capabilities.
Security owns confidential modules and authorization; state architecture owns authority/lifetime;
form-pattern owns submission. Cache guidance applies only with its framework.

Framework builds must check direct/transitive server-only imports when that boundary changes.
Initial HTML plus hydrated interaction supports rendering claims; a lexical DB hook cannot.
No React/RSC application, framework build or HTML interaction was executed for this prose revision.
The reduction is source-grounded correction, not an asserted consumer build success.
