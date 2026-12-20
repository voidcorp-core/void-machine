# Unwired hook retirement

The approved harness v9 plan's P2.11 removes eight optional shell entrypoints from
core sources, the marketplace assembly and the CLI archive. No native manifest,
pack, repository CI or repository Git hook called these eight scripts. Packaging
still distributed them, and global installation copied the whole hooks directory.
External manual callers remain unknown. This is a breaking file removal, not proof
that nobody used them or that no useful defect was ever detected.

## Evidence and retained owners

Probes ran on 2026-12-08. Qualitative overlap below is an inspection estimate, not
measured detection coverage. Existing skills own judgment; no lexical replacement
or new wrapper is introduced.

| Removed entrypoint | Evidence and retained owner | Coverage limit |
| --- | --- | --- |
| `anti-ai-slop-grep.sh` | Frontend design and UI review retain contextual copy judgment; six of eight lexical families are explicitly named. | No automatic equivalent; the other two phrases remain subject to contextual review. The script's advisory exit 2 could block Git. |
| `axe-precommit.sh` | The default `axe-static` package returned npm 404. Rendered axe CLI/core 4.14.1 detected an unnamed button, exit 1; naming it passed, exit 0. Accessibility owns rendered checks. | Custom configured commands may work. One page does not certify WCAG, keyboard use, assistive technology or an application. |
| `llm-cost-precommit.sh` | Application LLM policy retains all three concerns: model choice, output bounds and caching. | File-wide searches did not prove call-site compliance, prompt size or cache use. Provider-specific API controls still need verification. |
| `migration-lint.sh` | Squawk 2.75.0 rejected all five SQL families, exit 1: required field, rename, type change, drop and nonconcurrent index. Bounded alternatives passed, exit 0. | PostgreSQL 17 SQL only; no TypeScript extraction, live lock, backfill, volume or application compatibility proof. No consumer activation. |
| `migration-pr-template.sh` | Migration policy and code review retain all six topics: table, row count, locking, backfill, rollback and dev test. | Matching PR words never proved the operation or its safety; missing PR/base could skip checks. |
| `tsc-noemit-precommit.sh` | The repository invokes its configured `pnpm typecheck` from verification and CI. The verification pass of `void-implement` owns applicable project checks. | Equivalent diagnostics require the same compiler, configuration and scope. No claim that every consumer invokes them. |
| `ubiquitous-language-lint.sh` | Domain review retains vocabulary within each bounded context. | The script merged glossaries and compared them with selected staged files in full. Capitalized words do not prove domain meaning. No lexical equivalent claimed. |
| `viewport-screenshot-gate.sh` | Frontend, accessibility and verification retain review of actual mobile and desktop captures, plus keyboard and touch checks. | PR mentions could pass without an image; no image validation or automatic equivalent existed. |

Squawk distinguished a new table's index from an existing table's index. It also
rejected concurrent index creation inside a transaction. Passing expand examples
only added columns; they did not demonstrate subsequent synchronization or cutover.
Keeping a column avoided a drop; it did not prove that dropping it was compatible.

The axe probe used Chrome for Testing and ChromeDriver 159.0.8154.59 with an isolated
profile and sandbox enabled. In CLI 4.14.1, `--stdout --exit` reported the violation
but returned 0. The validated invocation uses `--save report.json --dir <reports>
--exit`; browser and driver selection must match the project's environment.
An output-writing error is a tool failure, not an accessibility finding.

Sources: [Squawk 2.75.0 rules](https://github.com/sbdchd/squawk/tree/v2.75.0/docs/docs),
[axe CLI source for the tested package](https://github.com/dequelabs/axe-core-npm/tree/722c21c130c574ad0aa52b27dc8eef12f03c89cd/packages/cli).
The probe dependencies and browser are not product dependencies.

## Existing installations and manual callers

1. Inventory manual Git hooks, shell scripts and custom commands that call these
   filenames. Native manifest inspection alone cannot establish their absence.
2. Preserve modified or unowned copies and manual configuration before changing
   calls. Replace technical checks with the project's configured typecheck,
   rendered axe and applicable SQL lint. Verify failure and success in that project.
3. Keep copy, vocabulary, migration safety, cost and capture judgment with the
   existing skills and reviewers. A standard tool does not replace those judgments.
4. Review installation ownership before cleanup. The local transaction removes
   obsolete receipt-owned files only when bytes and mode still match; it preserves
   changed and unowned files. These eight scripts were not selected by current
   local native manifests, so their presence alone proves no receipt ownership.
5. Treat the global plugin separately. The existing `install --global` replaces
   its plugin directory recursively and does not use this receipt transaction.
   Do not use it as safe cleanup for custom scripts. Explicit inventory, agreement
   and consumer/global cleanup belong to phase 7; P2.11 performs none.

The change leaves active native hooks, private hook libraries, secret guards,
scanner integration and journals intact. It adds no installer, shell alias or
automatic migration. Standard-tool delivery and consumer activation remain work
for phases 3, 6 and 7. Historical audit notes and parser fixtures remain historical
records, not current executable contracts.
