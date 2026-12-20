import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RETIRED_SKILLS } from '../../packages/hook-runner/src/retired-skills.js';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-ticket/SKILL.md', import.meta.url), 'utf8');
const ticket = raw.replace(/\s+/g, ' ');

describe('void-ticket carries the plan it absorbed', () => {
  it('retires void-plan and routes its names to void-ticket', () => {
    expect(existsSync(new URL('../../packages/core/src/skills/void-plan', import.meta.url))).toBe(false);
    for (const name of ['void-plan', 'plan', 'writing-plans']) expect(RETIRED_SKILLS[name]).toBe('void-ticket');
  });

  it('writes the plan file the milestone links to', () => {
    expect(ticket).toContain('docs/plans/YYYY-MM-DD-<topic>-plan.md');
    for (const key of ['status:', 'spec:', 'ticket:', 'high_risk:']) expect(raw).toMatch(new RegExp(`^${key}`, 'm'));
    expect(ticket).toMatch(/\*\*Execution handoff\*\* table: stable order key, title, dependency keys, estimate, human gate/);
    expect(ticket).toMatch(/With no tracker, keep a \*\*Resume point\*\*/);
    expect(ticket).toMatch(/With `high_risk: true`, recommend `void-plan-review`/);
  });

  it('slices tracer bullets and writes behavior with an explicit out of scope', () => {
    expect(ticket).toMatch(/Cut tracer bullets/);
    expect(ticket).toMatch(/expand, migrate in batches, contract/);
    expect(ticket).toMatch(/Describe behavior, not procedure/);
    expect(ticket).toMatch(/testable acceptance criteria, \*\*out of scope\*\*/);
  });

  it('keeps the autopilot authority out of ticket creation', () => {
    expect(ticket).toMatch(/`schemaVersion: 3`, boolean `enabled`, `progress\.provider\/scope\/states`/);
    expect(ticket).toMatch(/grant no consent; never create or migrate that authority here/);
    expect(ticket).toMatch(/read the membership back, and link the plan from the milestone/);
  });

  it('stays near the audit size', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(6144);
  });
});
