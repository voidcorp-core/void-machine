# PDF input and artifact ownership

P4.5 retires pdf-specialist v1 into void-make-pdf. The catalogue now contains
15 agents: 13 YAML contracts and two authored Markdown agents. No replacement
agent, alias, routing framework or PDF engine is introduced.

| Responsibility | Owner after fusion | Evidence boundary |
|---|---|---|
| Existing PDF inputs | void-make-pdf | Inspect directly; preserve source, signatures and forms |
| Safe content handling | void-make-pdf | Untrusted data, bounded tools, no automatic active content |
| PDF generation | Existing renderer selected by the skill | System browser only; missing engine is explicit |
| Fidelity, pagination, tables | void-make-pdf artifact inspection | Current PDF pages plus source comparison |
| Links and metadata | void-make-pdf artifact inspection | Actual annotations and PDF properties |
| Assigned accessible outcomes | visual-craft-director with artifact owner | Document structure and assistive evidence |
| Required independent judgment | Existing native read-only reviewer | Exact artifact brief, distinct from producer |
| Final proof handoff | void-verify | Observations and limitations, never inferred success |

The former role duplicated the artifact checklist and the skill delegated back to
that role. The skill now owns the checklist and supplies a bounded independent
review brief when required. An incoming PDF does not trigger generation. UI
viewport captures are not a prerequisite for non-UI document accessibility.

The source provenance is retained in the skill's `.source`. The removed v1 YAML
is preserved byte-for-byte in the specialist compatibility fixture. Historical
results remain bound to that contract; they cannot complete the general reviewer.
Synthetic engine tests use a fixture role rather than imply an active PDF agent.
Existing receipt-owned installation cleanup remains unchanged: managed intact
retired assets are removed; modified or unowned assets retain their protections.

## Observed local probes

The writer ran the existing app on a bounded French Markdown document with eight
sections, tables, accents, a link and page transitions. Tools already installed:
marked 14.1.4, puppeteer-core 23.11.1, Brave 158.1.100.62 selected through
CHROME_PATH, and Poppler 26.11.0. No tool or browser was installed.

The real PDF has four A4 pages, 69,509 bytes and numbered footers 1/4 through 4/4.
All four rendered pages were viewed. Accents, tables and content remained legible,
without observed clipping or overlap. Paragraphs cross pages; the final table
occupies page four alone. This is inspection evidence, not a publication-quality
claim. PDF metadata contains the requested title; the actual link annotation
contains the expected destination and was not opened. Structure extraction shows
headings and table cells. Tagged status does not establish accessible reading order
or conformance; assistive interaction, language and alternative-text outcomes were
not validated by this probe.

An explicit nonexistent CHROME_PATH produced the missing-browser diagnostic and
exit 1. This was an expected failure, not a skipped generation proof.

The incoming [W3C test PDF](https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf)
was downloaded with a 1 MiB bound, then inspected without generation or modification.
It has one A4 page, 13,264 bytes, no tags, and the extracted/rendered text
“Dummy PDF file”. Metadata, links and structure were inspected with Poppler.
No accessibility certification is claimed for this untagged document.

The worktree-local `.void/machine/pdf-fusion/` retains the probe script, exact
commands, logs, source, PDFs, all page captures and artifact SHA-256 identities.
The script bounds each command to 60 seconds and rendering to six pages. These
are writer probes, not an independent review or phase 5 comparative evaluation.

## Regression proof and limits

Before removal, the changed delivery/routing tests failed five assertions: the
PDF role still shipped and still routed, and the catalogue retained 14 contracts.
After source removal and both assemblies, the four targeted suites passed 70 tests.
They cover the 57-case routing/dispatch corpus, negative PDF routing, native
projection removal, bundled delivery and frozen-result identity. No prose-mirror
test claims the skill was followed merely because it contains certain words.
The three affected pure-engine suites pass 80 tests. The existing runtime delivery
suite passes 81 tests after adding the PDF-to-skill case: both runtimes cover
intact, modified and unowned old roles, including transactional rollback.

The app's existing sanitizer is a limited blacklist; this change does not certify
arbitrary raw HTML, CSS, remote resources or hostile PDFs as safe. The skill now
states that Chrome parses HTML before printing and requires reviewed content-only
input or suitable isolation. The old claims that encoded schemes are inert and
CSS prevents every split were removed. The renderer is still a monorepo app,
not a bundled consumer command. Independent final review belongs to the coordinator.
