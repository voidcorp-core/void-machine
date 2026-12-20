---
name: void-qa
description: QA a running app as a user, in a browser via claude-in-chrome or through a contract map for APIs, CLIs and webhooks. Worst-case data, atomic fixes, evidence report, report-only mode.
---

# void-qa

Test the running app the way its user will, before they do. Fix each in-scope defect in source
with its own commit, then verify again. This skill checks that behavior meets its contract;
`void-devex-audit` judges the developer experience of an API, CLI or SDK (time to first success,
error ergonomics, docs). Writing unit or E2E suites belongs to `void-tdd`, visual craft to
`void-frontend-design`. Attribution: `.source`.

## Scope and modes

- **Diff-aware** (default): map the diff to the affected pages, commands, contracts, states and
  viewports. Test the homepage only when it is affected or a required entry path. Keep mobile and
  desktop, keyboard and touch checks on the affected surface. A supplied URL names the target; it
  does not widen the scope.
- **Full**: explore the requested scope; only an explicit request selects it.
- **Quick** (`--quick`): load, console and broken links on the entry page and top 5 targets, or
  success plus the riskiest changed edge without a browser.
- **Regression** (`--regression <report>`): rerun the whole baseline scope, replay the earlier
  failures against the documented expectation, never the recorded buggy output, and report fixed,
  still failing and new apart. A missing or wrong-target baseline blocks the mode.
- **Worst-case** (`--worst-case <component>`): the data pass below.
- **Report-only** (`--report-only`): stop after the report; no fix, no commit.

Fixing needs a clean tree (`git status --porcelain` empty), so each fix is one commit. If it is
dirty, ask whether to commit, stash or stop. Report-only may run on a dirty tree.

## Browser pass (claude-in-chrome)

Load the tools in one ToolSearch call: `tabs_context_mcp`, `tabs_create_mcp`, `navigate`,
`computer`, `read_page`, `form_input`, `read_console_messages`, `read_network_requests`,
`resize_window`, `gif_creator`, all under `mcp__claude-in-chrome__`.

- Call `tabs_context_mcp` first and open a new tab; never reuse a tab id from another session.
- Permissions are per site. On a refusal, stop, name the site to allow and never retry the denied call.
- Never trigger `alert`, `confirm`, `prompt` or a browser modal: it blocks the extension. Warn
  the user before touching an element that may open one.
- It drives the user's real Chrome. A session without one has no browser pass; use the contract
  map instead and say so.
- After 2 or 3 failed calls, a page that will not load or an unexpected tangent, stop and ask.
- A submit that changes state follows the contract map's isolation rule below: never production
  or shared data, never a real payment, email or outbound webhook; without an isolated setup, ask.

1. Orient: screenshot, read the page, check the console, note the framework.
2. Explore the selected scope: click, fill and submit forms with empty, invalid, edge and overflow input,
   walk navigation, and reach the empty, loading, error and overflow states. Read the console
   after every action. After `resize_window`, check the screenshot size changed; otherwise mark
   mobile unverified.
3. Document each issue when found and after one reproduction: before, action and after for an
   interactive bug (a `gif_creator` recording for a flow), one annotated screenshot for a static one.
   Bind UI captures to the current diff, mobile and desktop for each applicable state. Redact
   credentials. Read every screenshot and show each one to the user; an unread capture proves nothing.
4. Visual pass only for a requested visual audit, a new or materially redesigned journey, or an
   unresolved in-scope usability defect: hand the captures to `void-frontend-design`'s review pass
   and `core:visual-craft-director` in fresh context. Routine diff-aware runs keep their captures
   and functional and accessibility checks without it. Capture keyboard, focus and accessible
   names; screenshots alone never prove accessible interaction. Without the browser or the
   captures, report the UI pass blocked.
5. Health score, only for a requested full audit or scored baseline: each category (console,
   links, visual, functional, UX, performance, content, accessibility) starts at 100, minus 25,
   15, 8 or 3 per critical, high, medium or low issue, never below 0; report the weighted average.

## Without a browser: the contract map

For an API, CLI, job, worker or webhook, or when no browser exists, probe each affected contract
with the repository's own commands and clients, synthetic data and synthetic credentials, never
the developer's own, in an isolated, resettable setup.
Without such a setup, a probe that changes state is blocked: record it not run, with the reason,
and ask. Never probe production or shared data, and never trigger a real payment, email or
outbound webhook.
Record per probe: contract and source, setup, exact command or request, expectation, outcome
(pass, fail, blocked, not run, inconclusive, not applicable with a reason), exit or status, stdout
and stderr apart, and the durable state before and after.

| Contract | Observe |
|---|---|
| Success | The final business effect, not only acceptance: a 2xx or an enqueue is not completion |
| Invalid input | One probe per documented rule, breaking only it: the declared rejection, no forbidden state change |
| Access | Valid, missing and invalid identity, wrong owner or role, and no effect when refused |
| CLI process | Exact exit code, stdout, stderr, and the files or state it changed |
| State transitions | Initial, intermediate and final states, and only permitted transitions |
| Timeout and cancel | Partial state, owned work stopped, recovery |
| Retry | The promised attempts and backoff, a terminal state, never unbounded |
| Duplicates | A repeated request or event, and how many durable effects it left |
| Concurrency | Competing operations in both completion orders, and the final invariant |
| Partial failure | Interrupt after an effect, restart or replay, then completion, dead letters, duplicates |

Never assume exactly-once delivery. A missing service blocks a probe; it never counts as a pass.
Name secrets by environment variable, never by value.

## Worst-case data pass

Fill one named component or screen with the hardest plausible data and report what breaks.

1. Data enters only through a fixture, a mock or stubbed handler, component props or an
   in-memory store, at the boundary the demo data uses. Never write it to a database or a seed,
   never send it to a remote API. A screen fed only by live data needs a dev-only mock first; ask.
2. Read the component and its data path, and map each rendered value to its real limit: a column,
   an API validator or a `maxLength`. Note
   every mismatch between front and back, and every value with no limit on either side.
3. Build one fixture within those limits: long names, emails and URLs, translated labels,
   large and zero counts, locale numbers, missing optional fields, plus empty, one and many
   states (many overflows the container and passes the first page).
4. Check each state at the real container width, 320px, the widest layout and 200% zoom, plus
   dark mode and right-to-left when the app supports them. Read every screenshot.
5. Report Broken (information lost: cut text, overlap, "1 members", a crash), Ugly (readable
   but degraded), Fragile (holds by luck: a fixed width, a flex child without `min-width: 0`),
   then the decisions for the user, then the fields that held.

Broken findings enter the fix loop with a regression test on the fixture, committed as a dev-only
fixture the production build excludes. Report-only changes nothing in the repository.

## Triage, fix loop and report

Diff-aware runs fix only demonstrated in-scope blocking defects in the changed contract. Report
findings outside that scope as limits or separate decisions; do not enter the fix loop for them
or for optional improvements. Broad audits fix by tier: quick critical and high, full adds
medium, `--exhaustive` all; severity alone never widens the scope. Mark what source cannot fix as
deferred. For each authorized defect, write the failing regression first
(`void-tdd`), make the minimal fix, verify the behavior, captures and console, and commit
`fix(qa): <issue>` with the cause and proof. Classify each fix verified, best-effort or reverted;
a fix that regresses is resolved or reverted, never claimed. In diff-aware delivery, reuse
`void-implement`'s bounded correction cycle and stop once the affected contract is proven; no
extra QA loop. In a broad audit, every 5 fixes or after a revert, check for drift: many files
touched, unrelated edits, only low severity left. Past that, or near 50 fixes, stop and show the
user.

The report names the scope, the states and viewports or contracts verified, real defects, proof,
fix status and limits, under the project's report location. It never contains a credential, token
or session cookie, in captures, requests or output alike. Read code only in the fix loop, to
locate a defect or, in the worst-case pass, to find real limits; never test by reading source. Never bootstrap a test framework or edit CI or agent instruction files (CLAUDE.md, AGENTS.md) here.
