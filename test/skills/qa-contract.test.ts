import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-qa/SKILL.md', import.meta.url), 'utf8');
const section = (heading: string): string => {
  const start = raw.indexOf(`## ${heading}`);
  const next = raw.indexOf('\n## ', start + 1);
  return start === -1 ? '' : raw.slice(start, next === -1 ? undefined : next);
};
const prose = (text: string): string =>
  text.replace(/^#+ .*$/gm, '').replace(/^\|.*$/gm, '').replace(/^\s*(?:- |\d+\. )/gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const has = (text: string, ...expected: string[]): void => {
  const set = new Set(prose(text).split(/(?<=[.;])\s+/));
  for (const sentence of expected) expect(set).toContain(sentence);
};

describe('qa tests with or without a browser, and with worst-case data', () => {
  it('is found for APIs, CLIs and webhooks as well as browsers', () => {
    const description = /^description: (.+)$/m.exec(raw)?.[1] ?? '';
    for (const trigger of ['browser', 'contract map', 'APIs', 'CLIs', 'webhooks', 'Worst-case', 'report-only']) {
      expect(description).toContain(trigger);
    }
  });

  it('keeps the claude-in-chrome safety rules', () => {
    has(
      section('Browser pass (claude-in-chrome)'),
      'Call `tabs_context_mcp` first and open a new tab;',
      'never reuse a tab id from another session.',
      'Never trigger `alert`, `confirm`, `prompt` or a browser modal: it blocks the extension.',
      'A session without one has no browser pass;',
      'use the contract map instead and say so.',
      'Permissions are per site.',
      'A submit that changes state follows the contract map\'s isolation rule below: never production or shared data, never a real payment, email or outbound webhook;',
      'without an isolated setup, ask.',
      'On a refusal, stop, name the site to allow and never retry the denied call.',
      'Redact credentials.',
      'Read every screenshot and show each one to the user;',
      'After 2 or 3 failed calls, a page that will not load or an unexpected tangent, stop and ask.',
    );
  });

  it('maps every functional contract and records each probe', () => {
    const map = section('Without a browser: the contract map');
    for (const row of ['| Success |', '| Invalid input |', '| Access |', '| CLI process |', '| State transitions |', '| Timeout and cancel |', '| Retry |', '| Duplicates |', '| Concurrency |', '| Partial failure |']) {
      expect(map).toContain(row);
    }
    expect(map).toContain('| Concurrency | Competing operations in both completion orders, and the final invariant |');
    expect(map).toContain('the declared rejection, no forbidden state change');
    expect(prose(map)).toContain(
      'Record per probe: contract and source, setup, exact command or request, expectation, outcome (pass, fail, blocked, not run, inconclusive, not applicable with a reason),',
    );
    expect(prose(map)).toContain('synthetic data and synthetic credentials, never the developer\'s own, in an isolated, resettable setup.');
    expect(map).toContain('a 2xx or an enqueue is not completion');
    expect(map).toContain('never unbounded');
    has(
      map,
      'Without such a setup, a probe that changes state is blocked: record it not run, with the reason, and ask.',
      'Never probe production or shared data, and never trigger a real payment, email or outbound webhook.',
      'Name secrets by environment variable, never by value.',
    );
    has(map, 'Never assume exactly-once delivery.', 'A missing service blocks a probe;', 'it never counts as a pass.');
    expect(prose(map)).toContain('exit or status, stdout and stderr apart, and the durable state before and after.');
  });

  it('keeps worst-case data away from real stores and reports by severity', () => {
    const pass = section('Worst-case data pass');
    has(
      pass,
      'Never write it to a database or a seed, never send it to a remote API.',
      'Read the component and its data path, and map each rendered value to its real limit: a column, an API validator or a `maxLength`.',
      'Report-only changes nothing in the repository.',
      'A screen fed only by live data needs a dev-only mock first;',
      'Broken findings enter the fix loop with a regression test on the fixture, committed as a dev-only fixture the production build excludes.',
    );
    for (const part of ['empty, one and many', '320px', '200% zoom', 'Broken (information lost', 'Ugly (readable', 'Fragile (holds by luck']) {
      expect(prose(pass)).toContain(part);
    }
  });

  it('submits forms and scores only on request, with a fixed rubric', () => {
    expect(prose(section('Browser pass (claude-in-chrome)'))).toContain('fill and submit forms with empty, invalid, edge and overflow input');
    expect(prose(section('Browser pass (claude-in-chrome)'))).toContain(
      'starts at 100, minus 25, 15, 8 or 3 per critical, high, medium or low issue, never below 0;',
    );
  });

  it('fixes only in scope, test first, one commit each', () => {
    has(
      section('Triage, fix loop and report'),
      'Diff-aware runs fix only demonstrated in-scope blocking defects in the changed contract.',
      'Classify each fix verified, best-effort or reverted;',
      'a fix that regresses is resolved or reverted, never claimed.',
      "In diff-aware delivery, reuse `void-implement`'s bounded correction cycle and stop once the affected contract is proven;",
      'no extra QA loop.',
      'In a broad audit, every 5 fixes or after a revert, check for drift: many files touched, unrelated edits, only low severity left.',
      'It never contains a credential, token or session cookie, in captures, requests or output alike.',
      'Never bootstrap a test framework or edit CI or agent instruction files (CLAUDE.md, AGENTS.md) here.',
    );
    expect(prose(section('Triage, fix loop and report'))).toContain('write the failing regression first (`void-tdd`)');
    has(
      section('Scope and modes'),
      'Fixing needs a clean tree (`git status --porcelain` empty), so each fix is one commit.',
      'Report-only (`--report-only`): stop after the report;',
      'no fix, no commit.',
      'A missing or wrong-target baseline blocks the mode.',
    );
    expect(prose(section('Scope and modes'))).toContain('rerun the whole baseline scope');
    expect(prose(section('Triage, fix loop and report'))).toContain(
      'Broad audits fix by tier: quick critical and high, full adds medium, `--exhaustive` all;',
    );
  });
});
