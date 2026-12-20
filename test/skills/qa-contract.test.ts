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
  it('is found for APIs, CLIs, jobs and webhooks as well as browsers', () => {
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
    );
  });

  it('maps every functional contract and records each probe', () => {
    const map = section('Without a browser: the contract map');
    for (const row of ['| Success |', '| Invalid input |', '| Access |', '| CLI process |', '| State transitions |', '| Timeout and cancel |', '| Retry |', '| Duplicates |', '| Concurrency |', '| Partial failure |']) {
      expect(map).toContain(row);
    }
    expect(map).toContain('a 2xx or an enqueue is not completion');
    expect(map).toContain('never unbounded');
    has(map, 'Never assume exactly-once delivery.', 'A missing service blocks a probe;', 'it never counts as a pass.');
    expect(prose(map)).toContain('exit or status, stdout and stderr apart, and the durable state before and after.');
  });

  it('keeps worst-case data away from real stores and reports by severity', () => {
    const pass = section('Worst-case data pass');
    has(
      pass,
      'Never write it to a database or a seed, never send it to a remote API.',
      'Map each rendered value to its real limit: a column, an API validator or a `maxLength`.',
      'Report-only changes nothing in the repository.',
    );
    for (const part of ['empty, one and many', '320px', '200% zoom', 'Broken (information lost', 'Ugly (readable', 'Fragile (holds by luck']) {
      expect(prose(pass)).toContain(part);
    }
  });

  it('fixes only in scope, test first, one commit each', () => {
    has(
      section('Triage, fix loop and report'),
      'Diff-aware runs fix only demonstrated in-scope blocking defects in the changed contract.',
      'A fix that regresses is reverted.',
      'Never bootstrap a test framework or edit CI here.',
    );
    expect(prose(section('Triage, fix loop and report'))).toContain('write the failing regression first (`void-tdd`)');
    has(section('Scope and modes'), 'Fixing needs a clean tree (`git status --porcelain` empty), so each fix is one commit.');
  });
});
