# Silent-failure review fusion

P4.3 folds `silent-failure-hunter` into `independent-code-reviewer` v2.
The catalogue now has 17 agents: 15 canonical YAML specialists and two authored
Markdown agents. The reviewer keeps its post-implementation routing and fresh,
read-only judgment; the fusion adds no second review or deterministic error gate.

## Responsibility transfer

| Previous responsibility | Owner and retained constraint |
| --- | --- |
| Empty or log-only catch | Reviewer traces the lost failure and caller consequence |
| Neutralized rejection | Reviewer follows the rejection owner through affected code |
| Un-awaited promise | Reviewer checks actual task ownership, beyond a `void` annotation |
| Discarded Result/status/error/exit code | Reviewer follows the failure branch to the consumer |
| Empty/default fallback | Reviewer distinguishes normal absence from broken I/O or parsing |
| Catch swallowing unexpected errors | Reviewer checks expected and unexpected error paths |
| Exact HEAD, base, acceptance and durable receipt | Reviewer retains the original contract |
| Targeted corrections and unresolved blockers | Reviewer retains scope and requires fresh resolution proof |

A syntax pattern alone cannot block. Deliberate ignores, bounded recovery, typed
failures and owned background work remain valid when their real contracts hold.
Each defect needs a location, lost error, caller consequence and resolution condition.
Deep architecture, security, doctrine, QA, accessibility, performance and product
audits stay with their existing owners.

The original hunter's provenance is retained in the reviewer's `.source`; its
historical audit remains unchanged. This is a responsibility fusion authorized by
phase 4, not a claim that a deterministic test measures review quality.

## Delivery and compatibility

Existing adapter tests exercise both runtimes. Unchanged receipt-owned retired
files disappear; modified files remain and are reported; unowned files remain.
Injected transaction failure restores removed files and the previous receipt.
No alias, install control or migration framework is added.

The exact v1 YAML survives in the specialist test fixtures. Completion parsing
still binds version and identity. The real dispatch test freezes v1, supplies v2,
and checks refusal without journal or plan mutation. Existing plans and receipts
are never relabeled. A project with a frozen v1 request must restore matching
assets or use an explicitly supported migration; this change adds no such migration.

Both compiled runtime projections share the same instructions and safety declarations.
Version, routing, catalogue, delivery and rollback tests prove mechanics only.
Native behavioral probes and the independent final review are separate coordinator
work; no native success is claimed here. No consumer installation is activated.
