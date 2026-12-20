---
name: void-source-driven-development
description: Ground every third-party config or API usage in the official docs for the installed version, not training memory. Verify the version; cite the reference when it helps. Use before writing any tool config.
---

# void-source-driven-development

Memory blends several versions of a tool into one plausible, wrong config. Before you configure or
call a third-party tool, ground the choice in the installed version. Attribution: `.source`.

1. **Resolve the version** from the lockfile, not the `package.json` range.
2. **Read the installed package first**: its types, README and CHANGELOG in `node_modules`, or
   the language's equivalent. They cannot drift from what runs.
3. **Then the official docs for that version**, never a tutorial or the latest docs for an older
   install. Read the section that governs the option you set.
4. **Resolve conflicts toward the source**: installed types and versioned docs beat memory and
   examples. A conflict you cannot resolve is a finding; surface it.
5. **Cite when non-obvious**: URL and section in the commit body or beside the config. A missing
   citation never blocks; unchecked semantics do.

Without network, use the installed package and any committed, version-pinned excerpt. If the
semantics stay uncertain, name the `tool@version` option and the doubt in the PR as a source
debt; verify it before the change ships.

Not for first-party code or built-ins with no version ambiguity.
