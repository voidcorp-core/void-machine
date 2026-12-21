/**
 * The read that answers three things, and the verdict that acts on it.
 *
 * `readSettings` used to answer `{}` to a parse error, so a writer could not
 * tell an absent file from one it must not touch. The end-to-end proof lives in
 * `test/cli/unreadable-settings-is-not-empty.test.ts`, against a real install;
 * this pins the two pure pieces it rests on.
 */

import { describe, expect, it } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PRODUCT_IDENTITY } from '@voidcorp/hook-runner';
import { inspectSettings, mergeLocalSettings, mergeSettings, readSettings, settingsWriteVerdict } from './settings.js';

function fileWith(content: string): string {
  const path = join(mkdtempSync(join(tmpdir(), 'void-settings-unit-')), 'settings.json');
  writeFileSync(path, content);
  return path;
}

describe('inspectSettings', () => {
  it('answers absent for a path with nothing at it', async () => {
    expect(await inspectSettings(join(tmpdir(), 'void-nothing-here', 'settings.json'))).toEqual({ kind: 'absent' });
  });

  it('answers unreadable for the trailing comma that breaks these files', async () => {
    expect(await inspectSettings(fileWith('{ "permissions": {}, }\n'))).toEqual({ kind: 'unreadable' });
  });

  it('hands back what the project wrote when it parses', async () => {
    const read = await inspectSettings(fileWith('{ "env": { "A": "1" } }\n'));

    expect(read.kind).toBe('present');
    expect(read.kind === 'present' && read.settings.env).toEqual({ A: '1' });
  });
});

describe('readSettings', () => {
  // Kept for readers that only report. A writer calling this is the defect.
  it('flattens both silences to empty, for callers that only report', async () => {
    expect(await readSettings(fileWith('{ "permissions": {}, }\n'))).toEqual({});
    expect(await readSettings(join(tmpdir(), 'void-nothing-here', 'settings.json'))).toEqual({});
  });
});

describe('settingsWriteVerdict', () => {
  it('scaffolds an absent file and merges a readable one, whatever force says', () => {
    for (const force of [false, true]) {
      expect(settingsWriteVerdict({ read: 'absent', force })).toBe('scaffold');
      expect(settingsWriteVerdict({ read: 'present', force })).toBe('merge');
    }
  });

  it('keeps an unreadable file, and only replaces it when asked in so many words', () => {
    expect(settingsWriteVerdict({ read: 'unreadable', force: false })).toBe('keep-unreadable');
    expect(settingsWriteVerdict({ read: 'unreadable', force: true })).toBe('overwrite-unreadable');
  });
});

const official = { source: { source: 'github', repo: PRODUCT_IDENTITY.repositorySlug } };
const legacyPlugins = {
  'harness@voidcorp': true,
  'harness-react@voidcorp': true,
  'harness-mobile@voidcorp': false,
  'forge@voidcorp': true,
  'harness-react@private-mirror': true,
  'other@elsewhere': false,
};

describe('mergeSettings', () => {
  it('removes the retired stack plugins by exact name under the official repository', () => {
    const merged = mergeSettings(
      { extraKnownMarketplaces: { voidcorp: official }, enabledPlugins: legacyPlugins },
      { marketplaceRepo: PRODUCT_IDENTITY.repositorySlug },
    );
    expect(merged.enabledPlugins).toEqual({
      'harness@voidcorp': true,
      'forge@voidcorp': true,
      'harness-react@private-mirror': true,
      'other@elsewhere': false,
    });
  });

  it('keeps the retired plugin names when voidcorp resolves to a private repository', () => {
    const merged = mergeSettings({ enabledPlugins: legacyPlugins }, { marketplaceRepo: 'acme/private' });
    expect(merged.enabledPlugins).toEqual(legacyPlugins);
  });

  it('decides from the configured private source even when the official one is requested', () => {
    const merged = mergeSettings(
      { extraKnownMarketplaces: { voidcorp: { source: { source: 'github', repo: 'acme/private' } } }, enabledPlugins: legacyPlugins },
      { marketplaceRepo: PRODUCT_IDENTITY.repositorySlug },
    );
    expect(merged.enabledPlugins).toEqual(legacyPlugins);
  });
});

describe('mergeLocalSettings', () => {
  it('drops the core plugin and retired stack plugins, and keeps forge with the marketplace it needs', () => {
    const merged = mergeLocalSettings({
      extraKnownMarketplaces: { voidcorp: official },
      enabledPlugins: legacyPlugins,
    }, {});
    expect(merged.enabledPlugins).toEqual({
      'forge@voidcorp': true,
      'harness-react@private-mirror': true,
      'other@elsewhere': false,
    });
    expect(merged.extraKnownMarketplaces).toEqual({ voidcorp: official });
  });

  it('drops the marketplace entry once no plugin of it remains', () => {
    const merged = mergeLocalSettings({
      extraKnownMarketplaces: { voidcorp: official, other: { source: { source: 'github', repo: 'o/o' } } },
      enabledPlugins: { 'harness@voidcorp': true, 'harness-react@voidcorp': true },
    }, {});
    expect(merged).not.toHaveProperty('enabledPlugins');
    expect(merged.extraKnownMarketplaces).toEqual({ other: { source: { source: 'github', repo: 'o/o' } } });
  });

  it('keeps the retired plugin names of a private voidcorp source', () => {
    const merged = mergeLocalSettings({
      extraKnownMarketplaces: { voidcorp: { source: { source: 'github', repo: 'acme/private' } } },
      enabledPlugins: { 'harness@voidcorp': true, 'harness-react@voidcorp': true },
    }, {});
    expect(merged.enabledPlugins).toEqual({ 'harness-react@voidcorp': true });
    expect(merged.extraKnownMarketplaces).toHaveProperty('voidcorp');
  });
});
