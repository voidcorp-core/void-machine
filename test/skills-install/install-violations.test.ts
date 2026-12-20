import { describe, expect, it } from 'vitest';
import { installViolations } from '../../scripts/check-skills-install.mjs';

// The skills installer is the 9.0 distribution channel. A project receives one
// canonical copy per skill in .agents/skills, a relative link from .claude/skills,
// and a lock that pins every skill. These cases name each way that layout breaks.
const healthy = () => ({
  expected: ['void-tdd', 'void-implement'],
  canonical: ['void-tdd', 'void-implement'],
  claudeLinks: {
    'void-tdd': '../../.agents/skills/void-tdd',
    'void-implement': '../../.agents/skills/void-implement',
  },
  lock: { version: 2, skills: { 'void-tdd': { computedHash: 'a' }, 'void-implement': { computedHash: 'b' } } },
  claudeEntries: ['void-tdd', 'void-implement'],
  duplicates: [] as string[],
  topLevel: ['.agents', '.claude', '.git', 'skills-lock.json'],
  executables: { 'void-tdd/scripts/run.sh': { source: true, installed: true } },
});

describe('skills installer layout', () => {
  it('accepts one canonical copy, relative Claude links and a complete lock', () => {
    expect(installViolations(healthy())).toEqual([]);
  });

  it('reports a shipped skill that was not installed, and an unknown one that was', () => {
    const input = { ...healthy(), canonical: ['void-tdd', 'void-other'] };
    expect(installViolations(input)).toEqual(expect.arrayContaining([
      'missing canonical copy: void-implement',
      'unexpected canonical copy: void-other',
    ]));
  });

  it('requires a relative link into the canonical copy for every skill', () => {
    const input = healthy();
    input.claudeLinks = { 'void-tdd': null, 'void-implement': '/abs/.agents/skills/void-implement' };
    expect(installViolations(input)).toEqual([
      'claude entry is not a link: void-tdd',
      'claude link does not point at its canonical copy: void-implement',
    ]);
  });

  it('tells a missing Claude link from a Claude entry without a canonical copy', () => {
    const input = healthy();
    input.claudeLinks = { 'void-tdd': '../../.agents/skills/void-tdd', 'void-implement': undefined };
    input.claudeEntries = ['void-tdd', 'void-copied'];
    expect(installViolations(input)).toEqual([
      'claude link missing: void-implement',
      'claude entry without canonical copy: void-copied',
    ]);
  });

  it('reports a skill name shipped by several plugins', () => {
    const input = { ...healthy(), duplicates: ['void-tdd'] };
    expect(installViolations(input)).toEqual(['skill name shipped by several plugins: void-tdd']);
  });

  it('requires a version 2 lock with a hash for each installed skill and nothing else', () => {
    const input = healthy();
    input.lock = { version: 1, skills: { 'void-tdd': null, 'void-gone': { computedHash: 'c' } } };
    expect(installViolations(input)).toEqual([
      'lock version is 1, expected 2',
      'lock entry without hash: void-tdd',
      'lock entry missing: void-implement',
      'lock entry for an uninstalled skill: void-gone',
    ]);
  });

  it('refuses links created for agents that were not selected', () => {
    const input = { ...healthy(), topLevel: [...healthy().topLevel, '.grok'] };
    expect(installViolations(input)).toEqual(['unexpected project entry: .grok']);
  });

  it('keeps the executable bit of a shipped script', () => {
    const input = { ...healthy(), executables: { 'void-tdd/scripts/run.sh': { source: true, installed: false } } };
    expect(installViolations(input)).toEqual(['executable bit lost: void-tdd/scripts/run.sh']);
  });
});
