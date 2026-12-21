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

  it('fills every field the parser reads, with no two headings on one field', () => {
    const fieldOf = new Map([...PARSER.matchAll(/^\s+'?([a-z ]+)'?: '([a-zA-Z]+)',$/gm)].map((m) => [m[1] ?? '', m[2] ?? '']));
    const allFields = new Set(fieldOf.values());
    const templateFields = new Set(headings.map((h) => fieldOf.get(h)));
    expect(allFields.size).toBe(10);
    expect(templateFields).toEqual(allFields);
  });

  it('uses the frontmatter keys the parser reads', () => {
    const keys = [...PARSER.matchAll(/frontmatterField\(bounded, '([a-z]+)'\)/g)].map((m) => m[1]).sort();
    const templateKeys = [...(/^---\n([\s\S]*?)\n---/.exec(template)?.[1] ?? '').matchAll(/^([a-z]+):/gm)].map((m) => m[1]).sort();
    expect(keys).toEqual(['branch', 'date', 'head']);
    expect(templateKeys).toEqual(keys);
  });

  it('keeps list items within the parser line limit', () => {
    expect(PARSER).toContain('const MAX_LINE = 200;');
    expect(template.split('\n').filter((line) => line.length > 200)).toEqual([]);
    expect(SKILL).toMatch(/List items stay under 200 characters/);
  });

  it('treats proofs as stale when HEAD moved and stays within 4 KB', () => {
    expect(SKILL.replace(/\s+/g, ' ')).toMatch(/If `HEAD`, the branch or a dirty file changed since a proof, treat it as stale/);
    expect(SKILL.replace(/\s+/g, ' ')).toMatch(/tested commit, dirty files and dependencies it ran on, and what changed since/);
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

