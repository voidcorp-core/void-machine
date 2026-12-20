import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SKILL = readFileSync(
  new URL('../../packages/core/src/skills/void-checkpoint/SKILL.md', import.meta.url),
  'utf8',
);

function frontmatter(source: string): string {
  return /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)?.[1] ?? '';
}

const PARSER = readFileSync(
  new URL('../../packages/mission-engine/src/session/checkpoint.ts', import.meta.url),
  'utf8',
);

describe('checkpoint template matches what resume parses', () => {
  const template = /```markdown\n([\s\S]*?)```/.exec(SKILL)?.[1] ?? '';
  const headings = [...template.matchAll(/^## (.+)$/gm)].map((m) => (m[1] ?? '').toLowerCase());
  const parsed = [...PARSER.matchAll(/^\s+'?([a-z ]+)'?: '(?:objective|position|state|nextAction|engagedWork|plannedWork|openLoops|deadEnds|assumptions|workingSet)',$/gm)]
    .map((m) => m[1] ?? '');

  it('uses only section titles the parser reads', () => {
    expect(headings.length).toBe(10);
    expect(headings.filter((h) => !parsed.includes(h))).toEqual([]);
  });

  it('covers every field the parser fills', () => {
    const fields = new Set([...PARSER.matchAll(/: '(objective|position|state|nextAction|engagedWork|plannedWork|openLoops|deadEnds|assumptions|workingSet)',$/gm)].map((m) => m[1]));
    expect(fields.size).toBe(10);
  });

  it('keeps list items within the parser line limit', () => {
    expect(PARSER).toContain('const MAX_LINE = 200;');
    expect(SKILL).toMatch(/List items stay under 200 characters/);
  });

  it('treats proofs as stale when HEAD moved and stays within 4 KB', () => {
    expect(SKILL.replace(/\s+/g, ' ')).toMatch(/If `HEAD` or the branch moved since it was written, treat every proof as stale/);
    expect(Buffer.byteLength(SKILL)).toBeLessThanOrEqual(4096);
  });
});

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

