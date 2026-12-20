import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const skill = (name: string): string =>
  readFileSync(new URL(`../../packages/core/src/skills/${name}/SKILL.md`, import.meta.url), 'utf8');

const implement = skill('void-implement');
const section = implement
  .slice(implement.indexOf('## Delegation and the review cycle'), implement.indexOf('## When to invoke'))
  .replace(/\s+/g, ' ');

describe('void-implement owns delegation and the bounded review cycle', () => {
  it('attributes a red test to the branch when the diff touched or caused it, or when in doubt', () => {
    expect(implement.replace(/\s+/g, ' ')).toContain('A red test the diff touched or caused is yours, and so is an ambiguous one');
  });

  it('stays at 8 KiB or less, the size the 9.0 plan set for the delivery skill', () => {
    expect(Buffer.byteLength(implement)).toBeLessThanOrEqual(8192);
  });

  it('keeps one writer per unit, without recursive delegation or silent fallback', () => {
    expect(section).toContain('keeps the unit through every correction and never delegates the whole cycle again');
    expect(section).toContain('Without native agents, work in sequence and say so');
    expect(section).toContain('a required independent review or isolation stays a blocker, never replaced by self-review');
  });

  it('briefs with pointers and isolates concurrent writers', () => {
    expect(section).toContain('Give pointers, not copies');
    expect(section).toContain("must preserve others' changes");
    expect(section).toContain('Concurrent writers need their own worktree and disjoint files; otherwise serialize');
  });

  it('collects honestly', () => {
    expect(section).toContain('A wait timeout is not a failure');
    expect(section).toContain('Reconcile an uncertain launch before retrying');
    expect(section).toContain('retry at most once, for a confirmed transient failure');
    expect(section).toContain('Send corrections to the same agent');
    expect(section).toContain('An explicit model choice by the user wins');
    expect(section).toContain('never downgrade a reviewer or a security judgment to save cost');
  });

  it('binds an independent review to the exact subject and never invents one', () => {
    for (const field of ['reviewedCommit', 'baseCommit', 'acceptance criteria hash']) expect(section).toContain(field);
    expect(section).toContain('fresh read-only context distinct from the writer');
    expect(section).toContain('`base...head` diff with both SHAs as data');
    expect(section).toContain('Never invent a review, an identity or an independence');
  });

  it('bounds corrections', () => {
    expect(section).toContain('An advisory finding never blocks');
    expect(section).toContain('At most two correction batches');
    expect(section).toContain('under `void-autopilot`, two review rounds in total');
    expect(section).toContain('consumes no batch and resets nothing');
    expect(section).toContain('Never declare completion with an unresolved blocking defect');
  });

  it.each(['void-brainstorm', 'void-ticket', 'void-implement', 'void-autopilot', 'void-checkpoint'])(
    '%s delegates natively, without superpowers delegation skills or the retired skill', (name) => {
      const text = skill(name);
      expect(text).not.toContain('void-orchestrate');
      expect(text).not.toContain('superpowers:dispatching-parallel-agents');
      expect(text).not.toContain('superpowers:subagent-driven-development');
    },
  );
});
