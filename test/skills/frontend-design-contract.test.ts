import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const skills = new URL('../../packages/core/src/skills/', import.meta.url);
const raw = readFileSync(new URL('void-frontend-design/SKILL.md', skills), 'utf8');
const section = (heading: string): string => {
  const start = raw.indexOf(`## ${heading}`);
  const next = raw.indexOf('\n## ', start + 1);
  return raw.slice(start, next === -1 ? undefined : next);
};
const prose = (text: string): string =>
  text.replace(/^#+ .*$/gm, '').replace(/^\s*(?:- |\d+\. )/gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const sentencesOf = (text: string): Set<string> => new Set(prose(text).split(/(?<=[.:;?])\s+/));

const ordered = (text: string, parts: readonly string[]): void => {
  const at = parts.map((part) => text.indexOf(part));
  expect(at.every((index) => index >= 0)).toBe(true);
  expect([...at].sort((x, y) => x - y)).toEqual(at);
};

describe('frontend-design builds and reviews a UI in one skill', () => {
  it('is found for building and for reviewing a UI', () => {
    const description = /^description: (.+)$/m.exec(raw)?.[1] ?? '';
    for (const trigger of ['Build', 'review', 'polish', 'state inventory']) expect(description).toContain(trigger);
  });

  it('orders information architecture before visual decisions, and the review passes', () => {
    ordered(prose(section('Before building')), ['The hierarchy:', 'One primary action;', 'Supporting context, recessed.', 'Only then type, color and motion']);
    ordered(prose(section('Reviewing an existing UI')), ['Slop test at two altitudes.', 'Critique.', 'State inventory.', 'Technical audit.', 'Scoped refine.']);
  });

  it('runs the static rules, then audits contrast, keyboard, overflow and performance', () => {
    expect(prose(section('Reviewing an existing UI'))).toContain(
      'Technical audit. Run the patterns in `references/static-rules.md` over the changed files; each hit is a candidate, and a confirmed one is a finding unless a recorded reason keeps it.',
    );
    expect(prose(section('Reviewing an existing UI'))).toContain(
      'Then contrast, keyboard path, focus order, names, 44px targets (`void-accessibility`), overflow at each breakpoint, LCP, layout-thrashing animation, image sizing.',
    );
  });

  it('keeps the restored craft specifics', () => {
    const rules = prose(section('Build rules'));
    for (const rule of [
      'committed (one color on 30 to 60% of the surface)',
      'ease-in on exit',
      '`pretty` on long prose',
      'Vary spacing for rhythm.',
      '`overflow: hidden` or `auto` escapes',
      'Under 250ms',
      'Three sizes (display, heading, body)',
    ]) {
      expect(rules).toContain(rule);
    }
    expect(prose(section('Banned AI tells'))).toContain('abstract 3D, blobs or orbs as the hero.');
  });

  it('replaces void-ui-review and stays within the always-loaded budget', () => {
    expect(existsSync(new URL('void-ui-review', skills))).toBe(false);
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(7168);
  });

  it('requires the brief and the information architecture order before building', () => {
    const s = sentencesOf(section('Before building'));
    expect(s).toContain('A missing or stale brief blocks implementation.');
    expect(s).toContain('One primary action;');
    expect(s).toContain('Only then type, color and motion, which express that order.');
  });

  it('holds both viewports and the banned tells', () => {
    expect(sentencesOf(section('Mobile-first on both viewports'))).toContain(
      'Both viewports reach full quality and are captured and inspected before merge.',
    );
    const bans = prose(section('Banned AI tells'));
    for (const tell of ['Gradient text', 'hero-metric template', 'cream, sand or beige body background', 'overflows its container', 'side-stripe border']) {
      expect(bans).toContain(tell);
    }
  });

  it('reviews with an explicit state inventory and a scoped refine', () => {
    const s = sentencesOf(section('Reviewing an existing UI'));
    expect(s).toContain('List every state the user can reach, as what they see:');
    expect(s).toContain('loading, empty, error, success, partial, offline, long and missing content, permission denied.');
    expect(s).toContain('A missing state is a finding.');
    expect(s).toContain('Fix findings with one named mode, never a rewrite:');
    expect(s).toContain('Rework until neither is obvious.');
  });

  it('keeps the independent verdict on current-diff captures', () => {
    const s = sentencesOf(section('Reviewing an existing UI'));
    expect(s).toContain('A changed UI needs an independent verdict.');
    expect(s).toContain('Missing captures, browser access, current-diff binding or test proof block approval;');
    expect(s).toContain('`void-qa` captures current-diff screenshots on both viewports and each applicable state.');
    expect(s).toContain('model judgment alone certifies nothing.');
  });

  it('ships no tokens or components and drives no browser', () => {
    expect(sentencesOf(section('Build rules'))).toContain(
      'this harness ships no tokens or components.',
    );
    expect(raw).not.toContain('@repo/ui');
    expect(prose(section('Boundaries'))).toContain('`void-qa` drives the browser; this skill never does, and makes no live request.');
  });
});
