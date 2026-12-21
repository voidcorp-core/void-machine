// Non-destructive read/merge/write for <project>/.claude/settings.json.
// Preserves user-written keys; only touches extraKnownMarketplaces.<our-name>
// and the enabledPlugins entries of our marketplace.

import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { CORE_PLUGIN_NAME, enabledPluginsKey, MARKETPLACE_NAME, MARKETPLACE_REPO, RETIRED_PACK_PLUGINS } from './marketplace.js';

export interface ClaudeSettings {
  readonly extraKnownMarketplaces?: Record<string, unknown>;
  readonly enabledPlugins?: Record<string, unknown>;
  readonly [k: string]: unknown;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface SettingsMutation {
  /** GitHub repo hosting the marketplace, `owner/name`, this repository when self-hosted. */
  readonly marketplaceRepo: string;
}

/**
 * What is at that path: nothing, something unparseable, or settings.
 *
 * Three answers rather than two, because a file that cannot be parsed is not an
 * empty one. Collapsing them returned `{}` for a trailing comma, the caller
 * merged into nothing and wrote the result, and the project lost its hooks, its
 * permissions and its environment without a word.
 */
export type SettingsRead =
  | { readonly kind: 'absent' }
  | { readonly kind: 'unreadable' }
  | { readonly kind: 'present'; readonly settings: ClaudeSettings };

export async function inspectSettings(settingsPath: string): Promise<SettingsRead> {
  if (!existsSync(settingsPath)) return { kind: 'absent' };
  try {
    return { kind: 'present', settings: JSON.parse(await readFile(settingsPath, 'utf8')) as ClaudeSettings };
  } catch {
    return { kind: 'unreadable' };
  }
}

/**
 * What a write should do with the file that is there.
 *
 * The same four answers `.void/config.json` already gets, for the same reason:
 * the two files are co-owned, and a project that cannot parse one of them has
 * not asked for it to be replaced. `--force` overwrites, and is named before the
 * write rather than discovered afterwards.
 */
export type SettingsWriteVerdict = 'scaffold' | 'merge' | 'keep-unreadable' | 'overwrite-unreadable';

export function settingsWriteVerdict(input: {
  readonly read: SettingsRead['kind'];
  readonly force: boolean;
}): SettingsWriteVerdict {
  if (input.read === 'absent') return 'scaffold';
  if (input.read === 'present') return 'merge';
  return input.force ? 'overwrite-unreadable' : 'keep-unreadable';
}

/**
 * The settings, treating anything unusable as none.
 *
 * For readers that only report. A writer must call `inspectSettings` instead:
 * the whole defect was a writer that could not tell the two apart.
 */
export async function readSettings(settingsPath: string): Promise<ClaudeSettings> {
  const read = await inspectSettings(settingsPath);
  return read.kind === 'present' ? read.settings : {};
}

/** Whether `extraKnownMarketplaces.voidcorp` names the official repository. */
export function voidcorpIsOfficial(settings: ClaudeSettings): boolean {
  const markets = settings.extraKnownMarketplaces;
  if (!isObject(markets)) return false;
  const entry = (markets as Record<string, unknown>)[MARKETPLACE_NAME];
  const source = isObject(entry) ? (entry as Record<string, unknown>).source : undefined;
  return isObject(source) && (source as Record<string, unknown>).repo === MARKETPLACE_REPO;
}

/**
 * The retired stack plugins, by exact name, when the official repository is the
 * one that no longer lists them. A private source of the same marketplace name
 * may still list them, so its entries stay.
 */
function withoutRetiredPlugins(plugins: Record<string, unknown>, official: boolean): Record<string, unknown> {
  if (!official) return plugins;
  const kept = { ...plugins };
  for (const name of RETIRED_PACK_PLUGINS) delete kept[enabledPluginsKey(name)];
  return kept;
}

/**
 * Merge our marketplace and the core plugin activation into settings without
 * touching other keys. The retired stack plugins are removed by exact name when
 * the configured marketplace is the official one: left in place, they ask
 * Claude Code for a plugin it no longer lists. Every other plugin stays.
 * Returns the merged object (ready to JSON.stringify).
 */
export function mergeSettings(existing: ClaudeSettings, mutation: SettingsMutation): ClaudeSettings {
  const markets = isObject(existing.extraKnownMarketplaces)
    ? { ...(existing.extraKnownMarketplaces as Record<string, unknown>) }
    : {};
  const plugins = isObject(existing.enabledPlugins)
    ? { ...(existing.enabledPlugins as Record<string, unknown>) }
    : {};

  // Decided from the source already configured, not the one requested: a
  // private catalogue may still list the retired names, and init replacing its
  // source (behaviour that predates the packs' retirement) must not also
  // remove its plugins. With no source configured, the requested one decides.
  const configured = isObject(markets[MARKETPLACE_NAME]);
  const official = configured ? voidcorpIsOfficial(existing) : mutation.marketplaceRepo === MARKETPLACE_REPO;
  markets[MARKETPLACE_NAME] = {
    source: {
      source: 'github',
      repo: mutation.marketplaceRepo,
    },
  };

  const kept = withoutRetiredPlugins(plugins, official);
  kept[enabledPluginsKey(CORE_PLUGIN_NAME)] = true;

  return {
    ...existing,
    extraKnownMarketplaces: markets,
    enabledPlugins: kept,
  };
}

function isHarnessHook(value: unknown): boolean {
  return JSON.stringify(value).includes('$CLAUDE_PROJECT_DIR/.void/hooks/')
    // biome-ignore lint/suspicious/noTemplateCurlyInString: matches the literal legacy plugin token.
    || JSON.stringify(value).includes('${CLAUDE_PLUGIN_ROOT}/hooks/');
}

/**
 * Merge local harness hooks without replacing user hooks. Re-running first
 * removes the prior local harness entries, so the operation is idempotent.
 * The local assets replace the core plugin, so its activation goes, with the
 * retired stack plugins under the official source. Any other plugin of the
 * marketplace stays, and so does the marketplace entry it resolves through.
 */
export function mergeLocalSettings(
  existing: ClaudeSettings,
  harnessHooks: Record<string, unknown>,
): ClaudeSettings {
  const currentHooks = isObject(existing.hooks) ? existing.hooks : {};
  const hooks: Record<string, unknown> = { ...currentHooks };
  for (const [event, configured] of Object.entries(harnessHooks)) {
    const userEntries = Array.isArray(currentHooks[event])
      ? currentHooks[event].filter((entry) => !isHarnessHook(entry))
      : [];
    hooks[event] = [...userEntries, ...(Array.isArray(configured) ? configured : [])];
  }

  const merged: Record<string, unknown> = { ...existing, hooks };
  let marketplaceStillUsed = false;
  if (isObject(existing.enabledPlugins)) {
    const plugins = withoutRetiredPlugins({ ...existing.enabledPlugins }, voidcorpIsOfficial(existing));
    delete plugins[enabledPluginsKey(CORE_PLUGIN_NAME)];
    marketplaceStillUsed = Object.keys(plugins).some((key) => key.endsWith(`@${MARKETPLACE_NAME}`));
    if (Object.keys(plugins).length > 0) merged.enabledPlugins = plugins;
    else delete merged.enabledPlugins;
  }
  if (isObject(existing.extraKnownMarketplaces) && !marketplaceStillUsed) {
    const markets = { ...existing.extraKnownMarketplaces };
    delete markets[MARKETPLACE_NAME];
    if (Object.keys(markets).length > 0) merged.extraKnownMarketplaces = markets;
    else delete merged.extraKnownMarketplaces;
  }
  return merged;
}

export async function writeSettings(settingsPath: string, value: ClaudeSettings): Promise<void> {
  await mkdir(dirname(settingsPath), { recursive: true });
  await writeFile(settingsPath, `${JSON.stringify(value, null, 2)}\n`);
}

export function settingsPathFor(projectRoot: string): string {
  return join(projectRoot, '.claude', 'settings.json');
}

/**
 * Read the marketplace repo from settings.json's extraKnownMarketplaces entry.
 * Returns the fallback if not present — used so add/remove/check/update never
 * silently re-pin a fork or private mirror to the default repo.
 */
export function marketplaceRepoFrom(
  settings: ClaudeSettings,
  fallback: string,
): string {
  const entry = (settings.extraKnownMarketplaces as Record<string, unknown> | undefined)?.[MARKETPLACE_NAME];
  if (entry && typeof entry === 'object') {
    const source = (entry as { source?: { repo?: string } }).source;
    if (source?.repo) return source.repo;
  }
  return fallback;
}
