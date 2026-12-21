import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const reference = read('../../packages/core/src/skills/void-code-review/references/performance-measurement.md');
const review = read('../../packages/core/src/skills/void-code-review/SKILL.md');
const prose = (text: string): string =>
  text.replace(/^#+ .*$/gm, '').replace(/^\s*(?:- |\d+\. )/gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const has = (text: string, ...expected: string[]): void => {
  const set = new Set(prose(text).split(/(?<=[.;?])\s+/));
  for (const sentence of expected) expect(set).toContain(sentence);
};

describe('a performance claim needs a number that survives seven questions', () => {
  it('is required by code review for any speed claim or budget', () => {
    expect(prose(review)).toContain(
      'A speed claim, a performance budget or a change made for speed needs a measured number that passes `references/performance-measurement.md`.',
    );
  });

  it('blocks on an unproven acceptance budget and questions an unmeasured claim', () => {
    has(
      reference,
      'Answer them from runs, never from a reading of the code.',
      'A budget the acceptance criteria name, unmeasured, inconclusive or exceeded, is a missing criterion and blocks.',
      'An unmeasured speed claim in prose is a `QUESTION:`, never a result.',
      'Inconclusive counts as unmeasured.',
    );
  });

  it('asks the seven questions in order', () => {
    const text = prose(reference);
    const order = ['What limits it?', 'Do both sides run like production?', 'Is it possible?', 'Did it fail?', 'Does it repeat?', 'Does it matter?', 'Did the work happen inside the timer?'].map((question) =>
      text.indexOf(question),
    );
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('demands repeated alternating runs and rejects gaps inside the noise', () => {
    has(
      reference,
      'At least 5 runs per side, alternating A, B, A, B.',
      'Report the median and the range.',
      'A gap inside the run-to-run range is no difference unless a paired test on the alternating runs (sign or signed-rank) shows a consistent shift.',
      'A new path with an absolute budget has no A side: report 5 runs against the budget.',
      'A one-run ballpark is allowed only when asked for, labelled as one run, with questions 4 and 7 answered.',
      'Await the work inside the timed region;',
      'Count errors, timeouts, retries and non-success responses, and check the output is right.',
    );
  });

  it('leads with a verdict and says when it is inconclusive', () => {
    has(
      reference,
      'The verdict leads: faster, slower, no measurable difference or inconclusive.',
      'It is inconclusive when the limiter is unknown, a side ran untuned, fewer than 5 runs back a comparison, or questions 4 and 7 have no answer;',
    );
  });

  it('names what to measure on each surface', () => {
    const text = prose(reference);
    for (const part of [
      'LCP, INP and CLS at the 75th percentile of field data, mobile and desktop apart;',
      'good is LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1.',
      'a page load yields no INP, so script the interactions or use TBT as the proxy, and never present lab numbers as the field percentile.',
      'Bundle: the JavaScript and CSS the route loads, from the build output.',
      'p50, p95 and p99 latency and throughput under load at realistic concurrency, with a constant arrival rate',
      '`ANALYZE` runs the statement: wrap a write in a transaction you roll back, never on production.',
      'Growth that does not level off is a leak candidate; two heap snapshots after the same repeated workload confirm it when objects keep accumulating that nothing should still hold.',
      'Query: the database\'s plan with real execution on production-shaped data, such as PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)`;',
      'A regression is a change for the worse past the baseline\'s range, or a new or larger breach of the project\'s budget;',
      'a change that improves but stays over budget is an improvement and still a budget miss.',
    ]) {
      expect(text).toContain(part);
    }
  });
});
