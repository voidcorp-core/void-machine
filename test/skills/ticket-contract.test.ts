import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RETIRED_SKILLS } from '../../packages/hook-runner/src/retired-skills.js';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-ticket/SKILL.md', import.meta.url), 'utf8');
const ticket = raw.replace(/\s+/g, ' ');
/** The text of one level-2 section, so a rule cannot pass by surviving elsewhere. */
const section = (title: string): string => {
  const start = ticket.indexOf(`## ${title}`);
  expect(start).toBeGreaterThanOrEqual(0);
  const end = ticket.indexOf(' ## ', start + 3);
  return ticket.slice(start, end < 0 ? undefined : end);
};
const sentences = (text: string): string[] => text.split(/(?<=[.:])\s+/);

describe('void-ticket carries the plan it absorbed', () => {
  it('retires void-plan and records void-ticket as its successor', () => {
    expect(existsSync(new URL('../../packages/core/src/skills/void-plan', import.meta.url))).toBe(false);
    for (const name of ['void-plan', 'plan', 'writing-plans']) expect(RETIRED_SKILLS[name]).toBe('void-ticket');
  });

  it('writes the plan for any multi-unit work, independent units included', () => {
    const slice = section('Slice');
    expect(slice).toContain(
      'Whenever the work has several units, dependencies or a continuity need, write the plan at `docs/plans/YYYY-MM-DD-<topic>-plan.md`, independent units included:',
    );
    expect(slice).toContain('**Execution handoff** table: stable order key, title, dependency keys, estimate, human gate.');
    expect(slice).toContain('Each unit names its verification gate, the observable check that must pass.');
    expect(slice).toContain('With no tracker, keep a **Resume point**');
    expect(slice).toContain('With `high_risk: true`, recommend `void-plan-review` before execution.');
    for (const key of ['title:', 'date:', 'status:', 'spec:', 'ticket:', 'high_risk:']) {
      expect(raw).toMatch(new RegExp(`^${key} `, 'm'));
    }
    expect(raw).toMatch(/^spec: .*# or quote the explicit request when there is no spec$/m);
    expect(raw).toMatch(/^high_risk: false {2}# payment, auth, production data migration, secrets or PII, LLM with user input$/m);
  });

  it('reads the approved plan and stops before implementation', () => {
    expect(section('Ingest')).toContain('the approved spec, the approved plan, brainstorm decisions');
    expect(ticket).toContain('it never starts implementation, and research it delegates approves nothing.');
  });

  it('closes the link both ways in the same change', () => {
    expect(section('Write the ticket')).toContain(
      'the ticket opens with the spec and plan paths, and their `ticket:` field gets the new id in the same change.',
    );
  });

  it('creates a second ticket only for a deliberately disjoint scope', () => {
    expect(section('Search the tracker before you write')).toContain(
      'either enrich it when the subject is the same, or, only when the scope is deliberately disjoint, create a linked ticket',
    );
  });

  it('slices tracer bullets and writes behavior with an explicit out of scope', () => {
    const slice = section('Slice');
    expect(slice).toContain('Cut tracer bullets');
    expect(slice).toContain('expand, migrate in batches, contract');
    const write = section('Write the ticket');
    expect(write).toContain('Describe behavior, not procedure');
    expect(write).toContain('testable acceptance criteria, **out of scope**');
  });

  it('places the tickets in the milestone and keeps consent out of ticket creation', () => {
    const milestone = section('Native milestone');
    expect(milestone).toContain(
      'put its tickets and dependencies in the native project and milestone, read the membership back, and link the plan from the milestone.',
    );
    expect(milestone).toContain('`schemaVersion: 3`, boolean `enabled`, `progress.provider/scope/states`.');
    expect(sentences(ticket).filter((s) => /consent/i.test(s))).toEqual([
      'Creating tickets, membership and checkpoint intentions grant no consent; never create or migrate that authority here.',
    ]);
  });

  it('stays near the audit size', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(6144);
  });
});
