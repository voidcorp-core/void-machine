import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-learn/SKILL.md', import.meta.url), 'utf8');
const learn = raw.replace(/\s+/g, ' ');
const format = readFileSync(new URL('../../docs/PROJECT-DOCTRINE-FORMAT.md', import.meta.url), 'utf8');

describe('learn keeps the doctrine contract', () => {
  it('owns the same section kinds the format page shows', () => {
    const kinds = [...raw.matchAll(/^\| \*\*([^*]+)\*\* \|/gm)].map((m) => m[1]).sort();
    const shown = [...format.matchAll(/^## (.+)$/gm)].map((m) => m[1]).sort();
    expect(kinds).toHaveLength(8);
    expect(kinds).toEqual(shown);
  });

  it('writes nothing and files nothing without an explicit yes', () => {
    expect(learn).toMatch(/Nothing is written or filed without an explicit yes/);
    expect(learn).toMatch(/silence or "maybe" is not consent/);
    expect(learn).toContain('gh issue create --repo voidcorp-core/void-machine');
  });

  it('turns a mechanical rule into a check and keeps prose for judgment', () => {
    expect(learn).toMatch(/becomes a deterministic check \(lint rule, hook, CI job\)/);
    expect(learn).toMatch(/Prose is for judgment no check can replace/);
  });

  it('places a rule under the heading the file already has and asks when unsure', () => {
    expect(learn).toMatch(/never create a second one/);
    expect(learn).toMatch(/never pick the closest string/);
  });

  it('stays within the 6 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(6144);
  });
});
