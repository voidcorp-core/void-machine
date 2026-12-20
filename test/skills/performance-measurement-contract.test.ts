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

  it('answers from runs and treats an unmeasured claim as a question', () => {
    has(reference, 'Answer them from runs, never from a reading of the code.', 'Unmeasured, a speed claim is a `QUESTION:`, never a result.');
  });

  it('asks the seven questions in order', () => {
    const text = prose(reference);
    const order = ['What limits it?', 'Do both sides run like production?', 'Is it possible?', 'Did it fail?', 'Does it repeat?', 'Does it matter?', 'Did the work happen?'].map((question) =>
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
      'A gap inside the run-to-run range is no difference.',
      'Count errors, timeouts, retries and non-success responses, and check the output is right.',
    );
  });

  it('leads with a verdict and says when it is inconclusive', () => {
    has(
      reference,
      'The verdict leads: faster, slower, no measurable difference or inconclusive.',
      'It is inconclusive when the limiter is unknown, a side ran untuned, or questions 4 and 7 have no answer;',
    );
  });

  it('names what to measure on each surface', () => {
    const text = prose(reference);
    for (const part of ['LCP under 2.5 s, INP under 200 ms, CLS under 0.1.', 'p50, p95 and p99 latency', '`EXPLAIN (ANALYZE, BUFFERS)`', 'growth that does not level off is a leak']) {
      expect(text).toContain(part);
    }
  });
});
