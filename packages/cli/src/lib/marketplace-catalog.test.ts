// Invariants on the self-hosted marketplace catalog (.claude-plugin/marketplace.json).
// It lists the plugin as a LOCAL subdirectory of this repo; these tests freeze
// the contract so the catalog can never silently drift from the real plugin:
// its source must exist and carry a plugin.json, and the core plugin is the
// only entry, since the whole catalogue ships as one plugin.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PRODUCT_IDENTITY } from '@voidcorp/hook-runner';
import { CORE_PLUGIN_NAME, MARKETPLACE_NAME, MARKETPLACE_REPO, RETIRED_PACK_PLUGINS } from './marketplace.js';

const here = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(here, '..', '..', '..', '..'); // cli/src/lib -> repo root
const catalog = JSON.parse(readFileSync(join(REPO_ROOT, '.claude-plugin', 'marketplace.json'), 'utf8')) as {
  name: string;
  plugins: { name: string; source: unknown }[];
};

describe('marketplace catalog invariants', () => {
  it('is named after the marketplace identity so harness@voidcorp keeps resolving', () => {
    expect(catalog.name).toBe(MARKETPLACE_NAME);
  });

  it('lists exactly the core plugin, no more, no less', () => {
    expect(catalog.plugins.map((p) => p.name)).toEqual([CORE_PLUGIN_NAME]);
  });

  it('every entry uses a local ./ source that exists and carries a plugin.json', () => {
    for (const plugin of catalog.plugins) {
      expect(typeof plugin.source, `${plugin.name} source must be a local string`).toBe('string');
      const src = plugin.source as string;
      expect(src.startsWith('./'), `${plugin.name} source must start with ./`).toBe(true);
      const dir = join(REPO_ROOT, src);
      expect(existsSync(dir), `${plugin.name} source dir missing: ${src}`).toBe(true);
      expect(
        existsSync(join(dir, '.claude-plugin', 'plugin.json')),
        `${plugin.name} has no plugin.json at ${src}`,
      ).toBe(true);
    }
  });
});

describe('marketplace identity', () => {
  it('self-hosts the catalog in this repo, marketplace still named after the entity', () => {
    // Name stays `voidcorp` so existing `harness@voidcorp` enabledPlugins keep resolving.
    expect(MARKETPLACE_NAME).toBe('voidcorp');
    expect(MARKETPLACE_REPO).toBe(PRODUCT_IDENTITY.repositorySlug);
  });

  it('names as retired only plugins the catalog no longer lists', () => {
    expect(RETIRED_PACK_PLUGINS).toHaveLength(6);
    for (const name of RETIRED_PACK_PLUGINS) expect(catalog.plugins.map((p) => p.name)).not.toContain(name);
  });
});
