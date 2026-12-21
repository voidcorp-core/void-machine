// What an installation made before the stack packs retired (adr:64d81199) still
// carries, and its removal. Three traces, each removed by exact name only:
//   - the `packs` pin map in .void/config.json;
//   - the retired stack plugins enabled in .claude/settings.json;
//   - the retired pack skills staged into .agents/skills for Codex. A marketplace
//     install records no receipt for them, so a folder is removed only when its
//     name is a retired pack skill AND its SKILL.md declares that same name, as
//     the harness wrote it. Any other folder stays the project's.
// `update` removes them; `check` reports them instead of "up to date".

import { existsSync } from 'node:fs';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CODEX_SKILLS_DIR, parseFrontmatter } from './codex-skills.js';
import { enabledPluginsKey, RETIRED_PACK_PLUGINS } from './marketplace.js';
import { inspectSettings, settingsPathFor, writeSettings } from './settings.js';

/** Every skill the six stack packs shipped, in the prefixed form of 8.x. */
const PACK_SKILLS = [
  'void-eas-build-profile', 'void-expo-config-plugins', 'void-expo-router-pattern', 'void-ota-update-strategy',
  'void-dependency-direction', 'void-package-extraction', 'void-service-package', 'void-turbo-pipeline-tuning',
  'void-cache-component-pattern', 'void-instrumentation-setup', 'void-loading-error-boundaries',
  'void-parallel-routes-slots', 'void-route-group-decision', 'void-install-prompt-ux', 'void-manifest-checklist',
  'void-offline-first-mutation', 'void-service-worker-strategy', 'void-client-vs-server-component',
  'void-form-pattern', 'void-state-architecture', 'void-env-validation', 'void-rate-limit-strategy',
  'void-server-action',
] as const;

/** The pack skill names, prefixed and in the bare form older releases staged. */
export const RETIRED_PACK_SKILLS: readonly string[] = PACK_SKILLS.flatMap((name) => [name, name.slice('void-'.length)]);

export interface LegacyPackState {
  /** `.void/config.json` still carries a `packs` key. */
  readonly configPacks: boolean;
  /** Retired stack plugin keys present in `.claude/settings.json` enabledPlugins. */
  readonly plugins: readonly string[];
  /** Project-relative folders of retired pack skills the harness staged for Codex. */
  readonly skills: readonly string[];
}

export function hasLegacyPacks(state: LegacyPackState): boolean {
  return state.configPacks || state.plugins.length > 0 || state.skills.length > 0;
}

/** One line naming what remains, for `update` and `check`. */
export function describeLegacyPacks(state: LegacyPackState): string {
  const parts: string[] = [];
  if (state.configPacks) parts.push('`packs` in .void/config.json');
  if (state.plugins.length > 0) parts.push(`enabled plugin(s) ${state.plugins.join(', ')}`);
  if (state.skills.length > 0) parts.push(`skill folder(s) ${state.skills.join(', ')}`);
  return parts.join('; ');
}

async function readConfigObject(root: string): Promise<Record<string, unknown> | undefined> {
  try {
    const parsed: unknown = JSON.parse(await readFile(join(root, '.void', 'config.json'), 'utf8'));
    return isRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && !!value && !Array.isArray(value);
}

async function enabledPlugins(root: string): Promise<Record<string, unknown> | undefined> {
  const read = await inspectSettings(settingsPathFor(root));
  if (read.kind !== 'present') return undefined;
  return isRecord(read.settings.enabledPlugins) ? read.settings.enabledPlugins : undefined;
}

async function stagedPackSkills(root: string): Promise<string[]> {
  const found: string[] = [];
  for (const name of RETIRED_PACK_SKILLS) {
    const relative = `${CODEX_SKILLS_DIR}/${name}`;
    let md: string;
    try {
      md = await readFile(join(root, relative, 'SKILL.md'), 'utf8');
    } catch {
      continue;
    }
    if (parseFrontmatter(md).name === name) found.push(relative);
  }
  return found;
}

/** Read-only: what the installation at `root` still carries of the retired packs. */
export async function observeLegacyPacks(root: string): Promise<LegacyPackState> {
  const config = await readConfigObject(root);
  const plugins = await enabledPlugins(root);
  return {
    configPacks: config !== undefined && Object.hasOwn(config, 'packs'),
    plugins: RETIRED_PACK_PLUGINS.map(enabledPluginsKey).filter((key) => plugins !== undefined && Object.hasOwn(plugins, key)),
    skills: await stagedPackSkills(root),
  };
}

/** Remove exactly what `observeLegacyPacks` reported; every other byte stays. */
export async function retireLegacyPacks(root: string, state: LegacyPackState): Promise<void> {
  if (state.configPacks) {
    const config = await readConfigObject(root);
    if (config !== undefined) {
      const { packs: _retired, ...rest } = config;
      await writeFile(join(root, '.void', 'config.json'), `${JSON.stringify(rest, null, 2)}\n`);
    }
  }
  if (state.plugins.length > 0) {
    const read = await inspectSettings(settingsPathFor(root));
    if (read.kind === 'present' && isRecord(read.settings.enabledPlugins)) {
      const kept = { ...read.settings.enabledPlugins };
      for (const key of state.plugins) delete kept[key];
      await writeSettings(settingsPathFor(root), { ...read.settings, enabledPlugins: kept });
    }
  }
  for (const relative of state.skills) {
    const path = join(root, relative);
    if (existsSync(path)) await rm(path, { recursive: true, force: true });
  }
}
