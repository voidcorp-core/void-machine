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

describe('frontend-design builds and reviews a UI in one skill', () => {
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
    expect(s).toContain('Missing captures, browser access or current-diff binding block approval;');
    expect(s).toContain('model judgment alone certifies nothing.');
  });

  it('ships no tokens or components and drives no browser', () => {
    expect(sentencesOf(section('Build rules'))).toContain(
      'this harness ships no tokens or components.',
    );
    expect(raw).not.toContain('@repo/ui');
    expect(sentencesOf(section('Boundaries'))).toContain('this skill never does.');
    expect(prose(section('Boundaries'))).toContain('`void-qa` drives the browser; this skill never does.');
  });
});
