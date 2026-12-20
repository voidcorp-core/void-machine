import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const skill = readFileSync(
  new URL('../../packages/core/src/skills/void-implement/SKILL.md', import.meta.url), 'utf8',
);

describe('preparation advice in the implement cycle', () => {

  it('collects actual advice from a native agent, never an invented one', () => {
    expect(skill).toContain('collect its actual response before code');
    expect(skill).toContain('author-owned evidence obligations');
    expect(skill).toContain('at most four');
    expect(skill).not.toMatch(/\bmission (dispatch|specialist-event|writer-event|verify|start)\b/);
  });

});
