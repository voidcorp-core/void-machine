import { describe, expect, it } from 'vitest';
import { CHECK_TTL_MS, freshCache, latestTag, lockedHarness, skipReason, updateNotice } from './check.js';

const lock = (ref: unknown, extra: Record<string, unknown> = {}) => ({
  version: 2,
  skills: {
    'void-setup': { source: 'acme/harness', sourceType: 'github', ref },
    'void-tdd': { source: 'acme/harness', sourceType: 'github', ref },
    'other-skill': { source: 'someone/else', sourceType: 'github', ref: 'v1.0.0' },
    ...extra,
  },
});

describe('lockedHarness', () => {
  it('reads the source, the release tag and every skill installed from that source', () => {
    expect(lockedHarness(lock('v9.0.0'))).toEqual({
      source: 'acme/harness', ref: 'v9.0.0', skills: ['void-setup', 'void-tdd'],
    });
  });

  it.each([undefined, 'develop', 'v9', 'v9.1.0-rc.1'])('stays silent without a stable release pin: %s', (ref) => {
    expect(lockedHarness(lock(ref))).toBeUndefined();
  });

  it('refuses a lock without void-setup or with an unusable source', () => {
    expect(lockedHarness({ skills: {} })).toBeUndefined();
    expect(lockedHarness('not a lock')).toBeUndefined();
    expect(lockedHarness({ skills: { 'void-setup': { source: '../x/y', ref: 'v9.0.0' } } })).toBeUndefined();
    expect(lockedHarness({ skills: { 'void-setup': { source: 'a/b/c', ref: 'v9.0.0' } } })).toBeUndefined();
    expect(lockedHarness({ skills: { 'void-setup': { source: '-o/harness', ref: 'v9.0.0' } } })).toBeUndefined();
  });

  it('keeps out a skill name that is not a plain identifier', () => {
    const harness = lockedHarness(lock('v9.0.0', { 'x; rm -rf /': { source: 'acme/harness', ref: 'v9.0.0' } }));
    expect(harness?.skills).toEqual(['void-setup', 'void-tdd']);
  });
});

describe('freshCache', () => {
  const now = 1_000_000_000_000;
  it('returns an entry younger than a day, with or without a latest tag', () => {
    expect(freshCache({ checkedAt: now - 1000, latest: 'v9.1.0' }, now)).toEqual({ checkedAt: now - 1000, latest: 'v9.1.0' });
    expect(freshCache({ checkedAt: now - 1000 }, now)).toEqual({ checkedAt: now - 1000 });
  });

  it('discards a stale, future-stamped or malformed entry', () => {
    expect(freshCache({ checkedAt: now - CHECK_TTL_MS - 1, latest: 'v9.1.0' }, now)).toBeUndefined();
    expect(freshCache({ checkedAt: now + 60_000, latest: 'v9.1.0' }, now)).toBeUndefined();
    expect(freshCache({ checkedAt: 'yesterday' }, now)).toBeUndefined();
    expect(freshCache({ checkedAt: now, latest: 'main' }, now)).toBeUndefined();
  });
});

describe('latestTag', () => {
  it('accepts only a published, stable release tag', () => {
    expect(latestTag({ tag_name: 'v9.1.0' })).toBe('v9.1.0');
    expect(latestTag({ tag_name: 'v9.1.0', prerelease: true })).toBeUndefined();
    expect(latestTag({ tag_name: 'v9.1.0', draft: true })).toBeUndefined();
    expect(latestTag({ tag_name: 'nightly' })).toBeUndefined();
    expect(latestTag(null)).toBeUndefined();
  });
});

describe('updateNotice', () => {
  const harness = { source: 'acme/harness', ref: 'v9.0.0', skills: ['void-setup', 'void-tdd'] };

  it('proposes the exact pinned command and asks for the person\'s yes', () => {
    const notice = updateNotice(harness, 'v9.1.0', ['claude-code', 'codex']);
    expect(notice).toContain('acme/harness v9.0.0 -> v9.1.0');
    expect(notice).toContain('npx skills add acme/harness@v9.1.0 -s void-setup void-tdd -a claude-code codex -y');
    expect(notice).toContain('explicit yes');
  });

  it('stays silent when current, ahead or not comparable', () => {
    expect(updateNotice(harness, 'v9.0.0', ['codex'])).toBeUndefined();
    expect(updateNotice(harness, 'v8.9.0', ['codex'])).toBeUndefined();
    expect(updateNotice(harness, undefined, ['codex'])).toBeUndefined();
  });
});

describe('skipReason', () => {
  it('skips CI and agent sessions spawned as workers', () => {
    expect(skipReason({ CI: 'true' }, {})).toBe('ci');
    expect(skipReason({ GITHUB_ACTIONS: 'true' }, {})).toBe('ci');
    expect(skipReason({}, { agent_id: 'a1' })).toBe('worker');
    expect(skipReason({}, { agent_type: 'general-purpose' })).toBe('worker');
  });

  it('runs in an ordinary interactive session', () => {
    expect(skipReason({ CI: 'false' }, { source: 'startup' })).toBeUndefined();
    expect(skipReason({}, undefined)).toBeUndefined();
  });
});
