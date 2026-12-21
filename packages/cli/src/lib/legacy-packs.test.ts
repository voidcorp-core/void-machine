import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RETIRED_PACK_SKILLS, V8_PACK_SKILLS } from './legacy-packs.js';

// Taken from the v8.0.1 tag, the last release with stack packs:
// git ls-tree -d --name-only v8.0.1 packages/packs/<pack>/src/skills/
const shipped: string[] = JSON.parse(
  readFileSync(new URL('./__fixtures__/v8.0.1-pack-skills.json', import.meta.url), 'utf8'),
);

describe('retired pack skills', () => {
  it('names every skill the stack packs shipped in v8.0.1', () => {
    expect([...V8_PACK_SKILLS].sort()).toEqual(shipped);
  });

  it('covers the bare names of releases before the prefix', () => {
    for (const name of shipped) expect(RETIRED_PACK_SKILLS).toContain(name.slice('void-'.length));
  });

  it('keeps each one in the retired-skill register', () => {
    // Read as text: the register belongs to hook-runner, which does not export it.
    const register = readFileSync(new URL('../../../hook-runner/src/retired-skills.ts', import.meta.url), 'utf8');
    for (const name of shipped) expect(register, name).toMatch(new RegExp(`'${name}':`));
  });
});
