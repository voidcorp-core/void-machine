// Identity of the self-hosted Claude Code marketplace and its single plugin.
// The whole catalogue ships as one plugin; there is no per-stack plugin.

import { PRODUCT_IDENTITY } from '@voidcorp/hook-runner';

/** Marketplace name used in `extraKnownMarketplaces` and `enabledPlugins`. */
export const MARKETPLACE_NAME = 'voidcorp';

/** Self-hosted marketplace: this repo IS the catalog. `.claude-plugin/marketplace.json`
 *  at the root lists the plugin as a local subdirectory (`./packages/core/dist`). */
export const MARKETPLACE_REPO = PRODUCT_IDENTITY.repositorySlug;

/** The plugin that carries the whole catalogue. */
export const CORE_PLUGIN_NAME = 'harness';

/** Compute the enabledPlugins key for a plugin: `<plugin>@<marketplace>`. */
export function enabledPluginsKey(pluginName: string): string {
  return `${pluginName}@${MARKETPLACE_NAME}`;
}

/**
 * The stack plugins this marketplace listed until the packs retired (adr:64d81199).
 * Exactly these, never a pattern: another plugin of the same marketplace, or a
 * private mirror, stays the project's.
 */
export const RETIRED_PACK_PLUGINS: readonly string[] = [
  'harness-monorepo', 'harness-react', 'harness-nextjs', 'harness-server', 'harness-pwa', 'harness-mobile',
];
