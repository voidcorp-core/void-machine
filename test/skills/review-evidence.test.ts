import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function read(path: string): string {
  return readFileSync(new URL(`../../packages/core/src/${path}`, import.meta.url), 'utf8').replace(/\s+/g, ' ');
}

const review = read('skills/void-code-review/SKILL.md');
const reviewer = read('specialists/independent-code-reviewer.yaml');

describe('code review keeps an evidence bar and a cross-runtime second model', () => {
  it('requires the four proofs of a blocker in the skill and in the reviewer agent', () => {
    for (const text of [review, reviewer]) {
      expect(text).toMatch(/cites `?path:line`?, quotes that line, gives a reachable trigger with its trace/);
      expect(text).toMatch(/no caller, guard or type prevents it/);
      expect(text).toMatch(/one root cause (is|as) one finding/i);
    }
  });

  it('reads every hunk that weakens a proof', () => {
    expect(review).toMatch(/hunk that weakens a proof: a test removed, skipped or focused/);
    expect(review).toMatch(/threshold lowered/);
    expect(reviewer).toMatch(/hunk that weakens a proof/);
  });

  it('runs the other runtime read-only as the second model in strict mode only', () => {
    expect(review).toContain('`codex exec --sandbox read-only` from Claude Code');
    expect(review).toContain('`claude -p --permission-mode plan` from Codex');
    expect(review).toMatch(/Strict mode is the final pass before a PR/);
    expect(review).toMatch(/other runtime is absent, report the limitation/);
  });

  it('keeps corrections bounded', () => {
    expect(review).toMatch(/new blocker shows a correction regression or a defect in the original scope/);
    expect(review).toContain('At most two correction batches');
  });
});
