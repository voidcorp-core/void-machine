/**
 * The autopilot skill is a contract with its scripts and with void-implement.
 *
 * Two properties decay silently and are worth a gate: that autopilot delegates the ticket
 * cycle instead of restating it, and that the skill and its scripts name the same commands,
 * so a coordinator never runs a command the script lost or misses a guard it gained.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = new URL('../../packages/core/src/skills/void-autopilot/', import.meta.url);
const SKILL = readFileSync(new URL('SKILL.md', DIR), 'utf8');
const TICKET_RUNNER = readFileSync(new URL('../void-implement/SKILL.md', DIR), 'utf8');
const BODY = SKILL.slice(SKILL.indexOf('\n---', 4) + 4);

/** Commands a script dispatches, read from its own source. */
function commandsOf(script: string, pattern: RegExp): string[] {
  const source = readFileSync(new URL(`scripts/${script}`, DIR), 'utf8');
  return [...(pattern.exec(source)?.[1] ?? '').matchAll(/\b([a-z]+)\b/g)].map((match) => match[1] ?? '').sort();
}

describe('autopilot skill frontmatter', () => {
  it('declares both runtimes, because the loop is runtime-neutral by design', () => {
    expect(readFileSync(new URL('harness.yaml', DIR), 'utf8')).toContain('runtimes: [claude, codex]');
  });
});

describe('delegation to implement', () => {
  it('names implement as the one owner of the per-ticket cycle', () => {
    expect(BODY).toMatch(/void-implement/);
    expect(BODY).toMatch(/owns no ticket cycle/i);
  });

  it('does not restate the quality passes implement owns', () => {
    const passes = ['Architecture pass', 'Migration safety', 'TDD implementation', 'Async + idempotency',
      'End-to-end tests', 'UX/UI pass', 'Security pass', 'Verification before completion'];
    expect(passes.filter((pass) => BODY.includes(pass))).toEqual([]);
    // Those headings really are implement's, so the check above tests something real.
    expect(passes.every((pass) => TICKET_RUNNER.includes(pass))).toBe(true);
  });
});

describe('the skill and its scripts name the same commands', () => {
  const integrate = commandsOf('integrate.mjs', /const COMMANDS = \{([^}]*)\}/);
  const documented = (script: string) =>
    [...new Set([...BODY.matchAll(new RegExp(`${script} ([a-z]+) `, 'g'))].map((match) => match[1] ?? ''))].sort();

  it('documents every integrate.mjs command, and only those', () => {
    expect(integrate.length).toBeGreaterThan(5);
    expect(documented('integrate\\.mjs')).toEqual(integrate);
  });

  it('documents the fingerprint check the coordinator runs', () => {
    expect(documented('fingerprint\\.mjs')).toEqual(['after']);
  });
});

describe('provenance', () => {
  it('ships a .source naming the local integration it distills', () => {
    const source = readFileSync(new URL('.source', DIR), 'utf8');
    expect(source).toMatch(/implement-spec/);
    expect(source).toMatch(/worktree/i);
  });
});
