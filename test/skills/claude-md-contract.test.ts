import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-claude-md/SKILL.md', import.meta.url), 'utf8');
const skill = raw.replace(/\s+/g, ' ');

describe('claude-md keeps its routing and pruning rules', () => {
  it('routes each instruction to its strongest enforcer', () => {
    for (const home of ['Formatter and linter config', '| A hook |', '`settings.json`', '`.claude/rules/`', 'nested `AGENTS.md`']) {
      expect(skill).toContain(home);
    }
  });

  it('climbs the edit ladder before adding a line', () => {
    const order = ['Fix it below the file', 'Earn its place', 'Edit, do not append', 'Pick its home', 'Rule, not story'];
    const positions = order.map((step) => skill.indexOf(step));
    expect(positions.every((at) => at >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('prunes by the deletion test, the no-op test and positive wording', () => {
    expect(skill).toMatch(/would removing it cause an error\? If not, delete it/);
    expect(skill).toMatch(/a line the model already follows by default says nothing/);
    expect(skill).toMatch(/A prohibition makes the forbidden behavior more available/);
    expect(skill).toMatch(/every command succeeds on the first try from a clean checkout/);
  });

  it('stays within the 4 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(4096);
  });
});
