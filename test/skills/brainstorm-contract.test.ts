import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-brainstorm/SKILL.md', import.meta.url), 'utf8');
const brainstorm = raw.replace(/\s+/g, ' ');

describe('brainstorm keeps the contract its readers depend on', () => {
  it('stays within the 5 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(5120);
  });

  it('writes a spec void-ticket can link back to', () => {
    expect(brainstorm).toContain('`docs/specs/YYYY-MM-DD-<topic>.md`');
    expect(brainstorm).toMatch(/`ticket` \(empty until `void-ticket` fills it and links back\)/);
  });

  it('describes behavior at the highest test boundary with an explicit out of scope', () => {
    expect(brainstorm).toMatch(/highest test boundary, without file paths/);
    expect(brainstorm).toContain('**Out of scope**');
    expect(brainstorm).toMatch(/each decision with the alternatives rejected and why/);
  });

  it('asks grounded questions in rounds with a recommendation and keeps the decision gate', () => {
    expect(brainstorm).toMatch(/whose prerequisites are settled, numbered, each with your recommended answer/);
    expect(brainstorm).toMatch(/Facts are yours to look up; the decisions are the user's/);
    expect(brainstorm).toMatch(/Never ask what you can read/);
    expect(brainstorm).toMatch(/Do not implement an unresolved choice that materially changes scope/);
  });

  it('engages when an exchange becomes design without being asked', () => {
    expect(brainstorm).toMatch(/Engage without being asked/);
    expect(brainstorm).toMatch(/Only for a raw product idea, not a scoped feature or a forge spec/);
    expect(brainstorm).toMatch(/Ask before producing anything token-intensive/);
    expect(brainstorm).toMatch(/Do not infer external authorization/);
  });
});
