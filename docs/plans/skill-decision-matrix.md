---
title: Skill Decision Matrix
date: 2026-05-29
status: current
owner: void-machine/core
purpose: Resolve skill boundaries without duplicating their procedures or installation inventory.
---

# Skill Decision Matrix

This guide describes the current source catalogue. Each linked skill owns its procedure;
this matrix identifies where related responsibilities meet. Counts live in the
[README inventory](../../README.md#use-the-skills-and-agents), checked against sources.
Source changes do not activate or publish an installed release.

## Code and contract boundaries

| Owner | Owns | Defers to |
|---|---|---|
| [void-tdd](../../packages/core/src/skills/void-tdd/SKILL.md) | The development cycle and its strict, souple or exploratory mode. | `void-testing` for test technique; `void-refactor` for behavior-preserving transformations. |
| [void-testing](../../packages/core/src/skills/void-testing/SKILL.md) | Behavioral coverage, assertions, fixtures and faithful test boundaries. | `void-tdd` for when tests precede production behavior; `void-migrations` for database mechanics. |
| [void-functional](../../packages/core/src/skills/void-functional/SKILL.md) | Pure data flow, typed errors, states and safe TypeScript expression. | `void-domain-driven-design` for domain meaning; `void-hexagonal-architecture` for I/O placement. |
| [void-refactor](../../packages/core/src/skills/void-refactor/SKILL.md) | Structure changes that preserve behavior within the accepted task. | `void-tdd` when behavior changes; architecture skills for changed boundaries. |
| [void-domain-driven-design](../../packages/core/src/skills/void-domain-driven-design/SKILL.md) | Domain vocabulary, bounded contexts and consistency boundaries. | `void-functional` for type representation; `void-hexagonal-architecture` for adapters. |
| [void-hexagonal-architecture](../../packages/core/src/skills/void-hexagonal-architecture/SKILL.md) | Dependency direction and the domain/I/O boundary. | `void-domain-driven-design` for domain meaning; packs for framework-specific choices. |
| [void-api-and-interface-design](../../packages/core/src/skills/void-api-and-interface-design/SKILL.md) | Public surface, compatibility and error contracts. | Architecture for boundary placement; `void-security` for trust validation; the user for breaking scope changes. |
| [void-code-review](../../packages/core/src/skills/void-code-review/SKILL.md) | Independent review of accepted scope, then diff quality, with an exact commit/base receipt. | `doctrine-critic` for doctrine analysis; `void-security` for focused security work. Review does not grant shipping authority. |

## Work, decisions and evidence

| Owner | Owns | Defers to |
|---|---|---|
| [void-brainstorm](../../packages/core/src/skills/void-brainstorm/SKILL.md) | Raw ideas and consequential design ambiguity. | `void-implement` for clear authorized implementation; `void-plan-review` for an existing written plan. |
| [void-plan](../../packages/core/src/skills/void-plan/SKILL.md) | Slices, dependencies and verification for an approved design. | `void-brainstorm` for unresolved design; `void-ticket` for tracker authoring. |
| [void-plan-review](../../packages/core/src/skills/void-plan-review/SKILL.md) | Critique of a written plan through product, engineering, design and developer-experience lenses. | The author for revisions; `void-code-review` once the subject is a diff. |
| [void-ticket](../../packages/core/src/skills/void-ticket/SKILL.md) | A self-contained tracker unit from accepted scope. | Planning for work sequence; the user for priority; `void-implement` for execution. |
| [void-implement](../../packages/core/src/skills/void-implement/SKILL.md) | One unit's delivery cycle, applicable specialist passes and commit/ship discipline. | Each specialist for its domain; `void-verify` for completion evidence; existing authority for merge or deployment. |
| [void-orchestrate](../../packages/core/src/skills/void-orchestrate/SKILL.md) | Native delegation, model choice, isolation, useful concurrency and observed worker lifecycle. | `void-implement` for each unit's cycle; the native runtime for execution and effective identity. |
| [void-autopilot](../../packages/core/src/skills/void-autopilot/SKILL.md) | The explicitly authorized in-session delivery loop, one worker and PR per ticket. | `void-implement` for each ticket; the CLI's fresh local verdict and authority checks for each merge. |
| [void-merge](../../packages/core/src/skills/void-merge/SKILL.md) | An explicitly requested PR queue, ordered dependencies and sequential merges. | Authors for content conflicts; applicable protection, review and human holds for merge authority. |
| [void-debug](../../packages/core/src/skills/void-debug/SKILL.md) | Root-cause investigation before a fix. | `void-observability` when visibility is missing; `void-tdd` for the reproducer and correction. |
| [void-verify](../../packages/core/src/skills/void-verify/SKILL.md) | Acceptance evidence, applicable checks and honest limits before completion claims. | The task for acceptance criteria; `void-implement` for applicable passes. Invocation and success require observed evidence. |
| [void-doctor](../../packages/core/src/skills/void-doctor/SKILL.md) | Installed harness health and actionable diagnostics. | The user mandate for repair; isolated self-host validation for working product sources. |
| [void-checkpoint](../../packages/core/src/skills/void-checkpoint/SKILL.md) | Session residue, context boundaries and the next physical action. | The declared tracker for execution state; `void-orchestrate` for delegated investigation; `void-learn` for durable rules. |
| [void-learn](../../packages/core/src/skills/void-learn/SKILL.md) | Routing a concrete lesson to project doctrine, a harness issue, or no capture. | The human for adoption; `void-decide` for structural decisions. Requested evaluation does not infer non-use from missing telemetry. |
| [void-retrospective](../../packages/core/src/skills/void-retrospective/SKILL.md) | Requested review of engineering evidence across a period. | `void-learn` for adopted lessons; `void-debug` for fixing an individual failure. |
| [void-source-driven-development](../../packages/core/src/skills/void-source-driven-development/SKILL.md) | Official contracts for the version actually used before configuring or calling a tool. | Design work for tool selection; `void-orchestrate` for bounded delegated reading. |
| [void-decide](../../packages/core/src/skills/void-decide/SKILL.md) | Durable structural choices and credible alternatives in Markdown records. | `void-plan` for execution order; `void-learn` for doctrine changes. Existing history and identities remain intact. |
| [void-claude-md](../../packages/core/src/skills/void-claude-md/SKILL.md) | Lean project instructions and progressive disclosure. | The project for its rules; `void-learn` for new doctrine. Here `AGENTS.md` owns shared instructions and `CLAUDE.md` imports them. |

Autopilot authority, protected paths and human holds belong to
[AUTOPILOT-AUTHORITY.md](../AUTOPILOT-AUTHORITY.md) and its linked contracts.
Each merge needs a clean independent local review bound to the exact head;
workers remain commit-only. Deployment promotion remains human. The retired
cluster/integration-PR model is not an alternate delivery path.

## Specialized concerns

| Owner | Owns | Defers to |
|---|---|---|
| [void-security](../../packages/core/src/skills/void-security/SKILL.md) | Trust boundaries, scoped credentials and Void safeguards for requested audits. | The required external Cloudflare `security-audit` skill for the full audit method; the human for audit scope and risk acceptance. |
| [void-observability](../../packages/core/src/skills/void-observability/SKILL.md) | Logs, traces, metrics and failure visibility. | `void-security` for secrets and personal-data boundaries. |
| [void-migrations](../../packages/core/src/skills/void-migrations/SKILL.md) | Safe database schema transitions, backfills and rollback mechanics. | `void-domain-driven-design` for the model; `void-testing` for faithful behavioral evidence. |
| [void-async-safety](../../packages/core/src/skills/void-async-safety/SKILL.md) | Idempotency, retries, deduplication and bounded asynchronous effects. | Architecture for boundary placement; `void-security` for replay and input threats. |
| [void-accessibility](../../packages/core/src/skills/void-accessibility/SKILL.md) | Semantic, keyboard, touch and assistive-access requirements. | `void-frontend-design` for visual composition; `void-ui-review` for the rendered audit. |
| [void-llm-cost-discipline](../../packages/core/src/skills/void-llm-cost-discipline/SKILL.md) | Application LLM quality, latency and cost decisions. | External `claude-api` for Anthropic mechanics; `void-orchestrate` for native agent model choice. |
| [void-frontend-design](../../packages/core/src/skills/void-frontend-design/SKILL.md) | Building interfaces across mobile and desktop. | `DESIGN.md` for brand choices; `void-accessibility` for accessibility; `void-ui-review` for audit. |
| [void-ui-review](../../packages/core/src/skills/void-ui-review/SKILL.md) | Review and scoped polish of an existing interface. | `void-frontend-design` for build guidance; `void-qa` for live behavioral exploration. |
| [void-devex-audit](../../packages/core/src/skills/void-devex-audit/SKILL.md) | Measured developer experience of an existing API, CLI, SDK or documentation. | `void-plan-review` for a written plan; `void-api-and-interface-design` for contract design. |
| [void-qa](../../packages/core/src/skills/void-qa/SKILL.md) | Live browser behavior, states and scoped regression fixes. | `void-ui-review` for visual judgment; `void-tdd` and `void-testing` for regression evidence. |
| [void-make-pdf](../../packages/core/src/skills/void-make-pdf/SKILL.md) | Generating an agreed PDF or inspecting an existing PDF. | The document's author for content and acceptance. |

External dependency declarations neither install their providers nor prove presence.
`claude-api` and Cloudflare's audit skill must be checked before their dependent work.
Automated setup verification and the two-hook target remain planned v9 work.
The current public shell inventory does not establish active runtime hook counts.

## Reconciliation and retained evidence

The [retired-name register](../../packages/hook-runner/src/retired-skills.ts) owns historical
name replacements. It supplies diagnostics, not native aliases or proof of installation.
The [CLI command catalogue](../../packages/cli/src/lib/command-catalog.ts) owns executable
commands. Structural decisions use `void-decide`; there is no `decisions new` command
or current graph/usage-audit workflow. Historical ADRs and adaptation audits stay readable;
Git retains this matrix's previous catalogue and routing descriptions.

The P2.10 review on 2026-12-08 found no justified addition to retained skill prose.
Accepted-scope review already existed in DEV-1411 (2026-11-25, commit `32299053`);
invocation versus proof was explicit in `void-verify` since `9a5513216` (2026-10-23).
PRs #614–#618 repair names, simplify existing review, fix Claude metadata and factual
references, and bound reviewer input/budget. These are not causal findings from the
December benchmark. Retained temporal UI probes belong to the P5 evaluation;
they add neither a skill rule nor a probabilistic repository gate.
