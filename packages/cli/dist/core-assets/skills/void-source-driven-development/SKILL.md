---
name: void-source-driven-development
description: Ground every third-party config or API usage in the official docs for the installed version, not training memory. Verify the version; cite the reference when it helps. Use before writing any tool config.
---

# void-source-driven-development

Memory blends several versions of a tool into one plausible, wrong config. Before you configure or
call a third-party tool, ground the choice in the version that runs. Attribution: `.source`.

1. **Resolve the version** from the lockfile or the pin (SHA, tag, digest), never from a range.
2. **Read the installed package first**: its types, README and CHANGELOG in `node_modules`, or the
   ecosystem's equivalent. Types show the API shape, not runtime defaults.
3. **Then the official docs for that version**, never a tutorial or the latest docs for an older
   install. Read the section that governs the option you set, and its defaults.
4. **Resolve conflicts toward the source**: versioned docs and installed code beat memory and
   examples. Types that disagree with the docs, or any conflict you cannot resolve, is a finding.
5. **Cite when non-obvious**: URL and section in the commit body or beside the config. A missing
   citation never blocks; unchecked semantics do.

Offline, never open the network you were denied (A3 in `docs/DECISIONS.md`). Treat a committed,
version-pinned excerpt as input and check that the option you set appears in it before trusting
it. If the semantics stay uncertain, record a source debt naming the `tool@version` option and the
doubt in the commit body or the PR. The change ships only once that doubt is verified.

Not for first-party code or built-ins with no version ambiguity.
