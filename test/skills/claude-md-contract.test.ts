import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-claude-md/SKILL.md', import.meta.url), 'utf8');
const skill = raw.replace(/\s+/g, ' ');

describe('claude-md keeps its routing and pruning rules', () => {
  it('routes each instruction to its strongest enforcer', () => {
    const table = raw.slice(raw.indexOf('| Instruction | Home |'));
    const rows = table.slice(0, table.indexOf('\n\n')).split('\n').slice(2);
    const routes = Object.fromEntries(rows.map((row) => row.split('|').slice(1, 3).map((cell) => cell.trim())));
    expect(routes).toMatchObject({
      'Style, formatting, naming, import order': 'Formatter and linter config',
      'Must happen every time': 'A hook',
      'Permissions, attribution, environment': '`settings.json`',
      'Example code': 'A `path:line` reference to the real code',
      'Long process, runbook, deep architecture': 'A doc reached by a pointer',
    });
    expect(routes['One area of the repo']).toMatch(/`\.claude\/rules\/` file with narrow `paths:`.*nested `AGENTS\.md`/);
    expect(routes['Config values, directory layout, `--help` output']).toMatch(/the run commands above stay/);
  });

  it('keeps the official size guidance', () => {
    expect(skill).toMatch(/under 200 lines per file; aim near 60/);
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
    expect(skill).toMatch(/Test it against the default by running the file, not by debate/);
    expect(skill).toMatch(/A prohibition makes the forbidden behavior more available/);
    expect(skill).toMatch(/keep one only as a hard guardrail, paired with its positive target/);
    expect(skill).toMatch(/Guardrails are the exception to brevity/);
    expect(skill).toMatch(/every command succeeds on the first try from a clean checkout/);
  });

  it('stays within the 4 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(4096);
  });
});
