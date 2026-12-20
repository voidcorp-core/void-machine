import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(
  new URL('../../packages/core/src/skills/void-source-driven-development/SKILL.md', import.meta.url),
  'utf8',
);
const skill = raw.replace(/\s+/g, ' ');

describe('source-driven development grounds third-party use in the installed version', () => {
  it('reads the lockfile version, the installed package, then the versioned docs, in order', () => {
    const steps = ['**Resolve the version** from the lockfile', '**Read the installed package first**', '**Then the official docs for that version**'];
    const at = steps.map((step) => skill.indexOf(step));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it('keeps the citation optional and the unchecked semantics blocking', () => {
    expect(skill).toContain('A missing citation never blocks; unchecked semantics do.');
    expect(skill).toContain('verify it before the change ships.');
  });

  it('stays within the 1.5 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(1600);
  });
});
