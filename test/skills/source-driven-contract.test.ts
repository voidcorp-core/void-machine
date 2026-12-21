import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(
  new URL('../../packages/core/src/skills/void-source-driven-development/SKILL.md', import.meta.url),
  'utf8',
);
const skill = raw.replace(/\s+/g, ' ');
/** Whole sentences, so a negation or a dropped clause cannot pass as a substring. */
const sentences = new Set(skill.split(/(?<=\.)\s+/));

describe('source-driven development grounds third-party use in the version that runs', () => {
  it('resolves the version, reads the installed package, then the versioned docs, in order', () => {
    const steps = ['**Resolve the version** from the lockfile or the pin', '**Read the installed package first**', '**Then the official docs for that version**'];
    const at = steps.map((step) => skill.indexOf(step));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(sentences).toContain('Types show the API shape, not runtime defaults.');
  });

  it('keeps the citation optional and unchecked semantics blocking', () => {
    expect(sentences).toContain('A missing citation never blocks; unchecked semantics do.');
  });

  it('records offline doubt as a source debt and ships only once it is verified', () => {
    expect(sentences).toContain('Offline, never open the network you were denied (A3 in `docs/DECISIONS.md`).');
    expect(sentences).toContain(
      'Treat a committed, version-pinned excerpt as input and check that the option you set appears in it before trusting it.',
    );
    expect(sentences).toContain(
      'If the semantics stay uncertain, record a source debt naming the `tool@version` option and the doubt in the commit body or the PR.',
    );
    expect(sentences).toContain('The change ships only once that doubt is verified.');
  });

  it('stays near the 1.5 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(1800);
  });
});
