/**
 * The autopilot skill is a contract with its scripts and with void-implement.
 *
 * Two properties decay silently and are worth a gate: that autopilot delegates the ticket
 * cycle instead of restating it, and that the skill and its scripts name the same commands,
 * with the same flags, so a coordinator never runs a command the script lost or calls one wrongly.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const DIR = new URL('../../packages/core/src/skills/void-autopilot/', import.meta.url);
const SKILL = readFileSync(new URL('SKILL.md', DIR), 'utf8');
const TICKET_RUNNER = readFileSync(new URL('../void-implement/SKILL.md', DIR), 'utf8');
const BODY = SKILL.slice(SKILL.indexOf('\n---', 4) + 4);

const INTEGRATE = readFileSync(new URL('scripts/integrate.mjs', DIR), 'utf8');

/** Commands a script dispatches, read from its own source. */
function commandsOf(source: string, pattern: RegExp): string[] {
  return [...(pattern.exec(source)?.[1] ?? '').matchAll(/\b([a-z]+)\b/g)].map((match) => match[1] ?? '').sort();
}

/** Each command's flags, from lines that start with the command, as `cmd: --a --b`. */
function flagsOf(lines: string[], prefix: string): string[] {
  return lines.flatMap((line) => {
    const match = new RegExp(`^${prefix}([a-z]+) (.*)$`).exec(line);
    if (match === null) return [];
    const flags = [...(match[2] ?? '').matchAll(/(--[a-z][a-z-]*)/g)].map((flag) => flag[1]).sort();
    return [`${match[1]}: ${flags.join(' ')}`];
  }).sort();
}

describe('autopilot skill frontmatter', () => {
  it('declares both runtimes, because the loop is runtime-neutral by design', () => {
    expect(readFileSync(new URL('harness.yaml', DIR), 'utf8')).toContain('runtimes: [claude, codex]');
  });
});

describe('autopilot skill size and review', () => {
  it('stays within the 12 KiB audit target', () => {
    expect(Buffer.byteLength(SKILL)).toBeLessThanOrEqual(12288);
  });

  it('keeps consent, ticket and provider refusals explicit', () => {
    const body = BODY.replace(/\s+/g, ' ');
    expect(body).toMatch(/`enabled: true`.*`enabled: false`, an absent, older or unreadable block refuses/);
    expect(body).toMatch(/never closes, cancels or deletes a ticket/);
    expect(body).toMatch(/provider capability \(read, claim, move\) stops selection/);
  });

  it('sends a diff touching security or a migration to the strict second model', () => {
    expect(BODY.replace(/\s+/g, ' ')).toMatch(/security or a migration also gets the second model of `void-code-review` strict mode; a blocker from it goes back to the worker/);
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
  const integrate = commandsOf(INTEGRATE, /const COMMANDS = \{([^}]*)\}/);
  const documented = (script: string) =>
    [...new Set([...BODY.matchAll(new RegExp(`${script} ([a-z]+) `, 'g'))].map((match) => match[1] ?? ''))].sort();

  it('documents every integrate.mjs command, and only those', () => {
    expect(integrate.length).toBeGreaterThan(5);
    expect(documented('integrate\\.mjs')).toEqual(integrate);
  });

  it('documents the flags each command takes, as its usage header states them', () => {
    const header = INTEGRATE.slice(0, INTEGRATE.indexOf('\nimport '));
    const usage = flagsOf(header.split('\n').filter((line) => /^\/\/ {3}[a-z]+ +--/.test(line)).map((line) => line.slice(5)), '');
    const table = flagsOf(BODY.split('\n').filter((line) => line.startsWith('| `integrate.mjs '))
      .map((line) => line.slice('| `integrate.mjs '.length).replace(/` \|.*$/, '')), '');
    expect(usage.length).toBe(integrate.length);
    expect(table).toEqual(usage);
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
