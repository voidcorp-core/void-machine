import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SKILL = readFileSync(
  new URL('../../packages/core/src/skills/void-checkpoint/SKILL.md', import.meta.url),
  'utf8',
);

function frontmatter(source: string): string {
  return /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)?.[1] ?? '';
}

describe('checkpoint frontmatter', () => {
  it('declares both runtimes, because a handoff is not a Claude-only artefact', () => {
    // The runtimes declaration is harness metadata, so it lives in the sidecar:
    // a SKILL.md carries only the six fields the Agent Skills spec defines.
    expect(readFileSync(new URL('../../packages/core/src/skills/void-checkpoint/harness.yaml', import.meta.url), 'utf8'))
      .toContain('runtimes: [claude, codex]');
  });

  it('keeps its description within the discovery budget', () => {
    const description = /^description:\s*(.*)$/m.exec(frontmatter(SKILL))?.[1] ?? '';
    expect(description.length).toBeGreaterThan(0);
    expect(description.length).toBeLessThanOrEqual(250);
  });

});

