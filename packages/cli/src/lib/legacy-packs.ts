// What an installation made before the stack packs retired (adr:64d81199) still
// carries, and its removal. The rule: delete only what the harness can prove it
// installed, and keep its records consistent.
//   - The `packs` pin map in .void/config.json is the harness's own field.
//   - The six retired stack plugins are removed from settings only while the
//     `voidcorp` marketplace points at the official repository; a private source
//     may still list them, so they stay and are reported.
//   - A retired pack skill file is removed only when the install receipt (bytes
//     and mode) or the install manifest (bytes) records it and it is unchanged.
//     A file no record lists, or a modified one, stays; its folder is reported
//     for the person to remove. The records drop every retired pack path, so
//     they describe only what the harness still owns.
// `update` removes; `check` and `doctor` report what remains.

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { lstat, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { buildInstallManifest, INSTALL_MANIFEST_PATH, readInstallManifest } from './install-manifest.js';
import { enabledPluginsKey, MARKETPLACE_NAME, RETIRED_PACK_PLUGINS } from './marketplace.js';
import { encodeReceipt, INSTALL_RECEIPT_PATH, pruneEmptyParents, readInstallReceipt } from './receipts.js';
import { inspectSettings, settingsPathFor, voidcorpIsOfficial, writeSettings } from './settings.js';

/**
 * Every skill the six stack packs shipped in v8.0.1, the last release that had
 * them. Pinned against `__fixtures__/v8.0.1-pack-skills.json`, taken from the tag.
 */
export const V8_PACK_SKILLS: readonly string[] = [
  'void-accessibility-check', 'void-background-job-pattern', 'void-cache-component-pattern',
  'void-client-vs-server-component', 'void-dependency-direction', 'void-drizzle-migration-safe',
  'void-eas-build-profile', 'void-env-validation', 'void-expo-config-plugins', 'void-expo-router-pattern',
  'void-form-pattern', 'void-install-prompt-ux', 'void-instrumentation-setup', 'void-loading-error-boundaries',
  'void-manifest-checklist', 'void-offline-first-mutation', 'void-ota-update-strategy', 'void-package-extraction',
  'void-parallel-routes-slots', 'void-rate-limit-strategy', 'void-route-group-decision', 'void-server-action',
  'void-service-package', 'void-service-worker-strategy', 'void-state-architecture', 'void-testing-server-modules',
  'void-turbo-pipeline-tuning', 'void-webhook-handler-pattern',
];

/** The pack skill names, prefixed and in the bare form releases before the prefix staged. */
export const RETIRED_PACK_SKILLS: readonly string[] = V8_PACK_SKILLS.flatMap((name) => [name, name.slice('void-'.length)]);

const SKILL_ROOTS = ['.agents/skills', '.claude/skills'] as const;

/** The retired pack skill folder a project path sits in, if any. */
function retiredFolderOf(path: string): string | undefined {
  for (const root of SKILL_ROOTS) {
    if (!path.startsWith(`${root}/`)) continue;
    const name = path.slice(root.length + 1).split('/')[0] ?? '';
    if (RETIRED_PACK_SKILLS.includes(name)) return `${root}/${name}`;
  }
  return undefined;
}

export interface LegacyPackState {
  /** `.void/config.json` still carries a `packs` key. */
  readonly configPacks: boolean;
  /** Retired plugin keys enabled while `voidcorp` is the official repository: removable. */
  readonly plugins: readonly string[];
  /** Retired plugin keys under a `voidcorp` source that is not the official one: kept. */
  readonly keptPlugins: readonly string[];
  /** Retired pack paths the receipt or the manifest still lists. */
  readonly recorded: readonly string[];
  /** Of those, the files present and unchanged since the harness wrote them. */
  readonly removable: readonly string[];
  /** Retired pack skill folders present on disk. */
  readonly folders: readonly string[];
}

export function hasLegacyPacks(state: LegacyPackState): boolean {
  return state.configPacks || state.plugins.length > 0 || state.keptPlugins.length > 0
    || state.recorded.length > 0 || state.folders.length > 0;
}

/** What `update` can act on: anything else is the person's to decide. */
export function hasRemovableLegacyPacks(state: LegacyPackState): boolean {
  return state.configPacks || state.plugins.length > 0 || state.recorded.length > 0;
}

/** One line naming what remains, for `update`, `check` and `doctor`. */
export function describeLegacyPacks(state: LegacyPackState): string {
  const parts: string[] = [];
  if (state.configPacks) parts.push('`packs` in .void/config.json');
  if (state.plugins.length > 0) parts.push(`enabled plugin(s) ${state.plugins.join(', ')}`);
  if (state.keptPlugins.length > 0) {
    parts.push(`plugin(s) ${state.keptPlugins.join(', ')} under a non-official ${MARKETPLACE_NAME} marketplace`);
  }
  if (state.recorded.length > 0) parts.push(`${state.recorded.length} recorded pack skill file(s)`);
  if (state.folders.length > 0) parts.push(`skill folder(s) ${state.folders.join(', ')}`);
  return parts.join('; ');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && !!value && !Array.isArray(value);
}

function sha256(content: Uint8Array): string {
  return createHash('sha256').update(content).digest('hex');
}

async function readConfigObject(root: string): Promise<Record<string, unknown> | undefined> {
  try {
    const parsed: unknown = JSON.parse(await readFile(join(root, '.void', 'config.json'), 'utf8'));
    return isRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

async function observePlugins(root: string): Promise<{ plugins: string[]; keptPlugins: string[] }> {
  const read = await inspectSettings(settingsPathFor(root));
  if (read.kind !== 'present' || !isRecord(read.settings.enabledPlugins)) return { plugins: [], keptPlugins: [] };
  const enabled = read.settings.enabledPlugins;
  const present = RETIRED_PACK_PLUGINS.map(enabledPluginsKey).filter((key) => Object.hasOwn(enabled, key));
  return voidcorpIsOfficial(read.settings) ? { plugins: present, keptPlugins: [] } : { plugins: [], keptPlugins: present };
}

/** A recorded file the harness can still prove it wrote: present, regular, same bytes (and mode). */
async function unchanged(root: string, path: string, digest: string, mode: number | undefined): Promise<boolean> {
  try {
    const absolute = join(root, ...path.split('/'));
    const info = await lstat(absolute);
    if (!info.isFile() || (mode !== undefined && (info.mode & 0o777) !== mode)) return false;
    return sha256(await readFile(absolute)) === digest;
  } catch {
    return false;
  }
}

/** Read-only: what the installation at `root` still carries of the retired packs. */
export async function observeLegacyPacks(root: string): Promise<LegacyPackState> {
  const config = await readConfigObject(root);
  const receipt = await readInstallReceipt(root);
  const manifest = readInstallManifest(root);
  const records = new Map<string, { sha256: string; mode?: number }>();
  for (const file of manifest?.files ?? []) {
    if (retiredFolderOf(file.path) !== undefined) records.set(file.path, { sha256: file.sha256 });
  }
  // The receipt also binds the mode, so its claim wins over the manifest's.
  for (const file of receipt?.files ?? []) {
    if (retiredFolderOf(file.path) !== undefined) records.set(file.path, { sha256: file.sha256, mode: file.mode });
  }
  const removable: string[] = [];
  for (const [path, record] of records) {
    if (await unchanged(root, path, record.sha256, record.mode)) removable.push(path);
  }
  const folders = SKILL_ROOTS.flatMap((skills) => RETIRED_PACK_SKILLS
    .map((name) => `${skills}/${name}`)
    .filter((folder) => existsSync(join(root, ...folder.split('/')))));
  return {
    configPacks: config !== undefined && Object.hasOwn(config, 'packs'),
    ...await observePlugins(root),
    recorded: [...records.keys()].sort(),
    removable: removable.sort(),
    folders,
  };
}

/**
 * Remove what the harness can prove it owns, and rewrite the receipt and the
 * manifest in the same operation so neither names a path it no longer claims.
 * Returns the state left afterwards: only what the person has to decide.
 */
export async function retireLegacyPacks(root: string, state: LegacyPackState): Promise<LegacyPackState> {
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
  for (const path of state.removable) {
    const absolute = join(root, ...path.split('/'));
    await unlink(absolute);
    await pruneEmptyParents(root, absolute);
  }
  if (state.recorded.length > 0) await dropFromRecords(root, new Set(state.recorded));
  return observeLegacyPacks(root);
}

async function dropFromRecords(root: string, dropped: ReadonlySet<string>): Promise<void> {
  const manifest = readInstallManifest(root);
  let manifestDigest: string | undefined;
  if (manifest !== undefined) {
    const next = buildInstallManifest(
      manifest.version,
      manifest.files.filter((file) => !dropped.has(file.path)),
      manifest.projectDoctrineTemplateSha256,
    );
    const body = `${JSON.stringify(next, null, 2)}\n`;
    await writeFile(join(root, ...INSTALL_MANIFEST_PATH.split('/')), body);
    manifestDigest = sha256(Buffer.from(body));
  }
  const receipt = await readInstallReceipt(root);
  if (receipt === undefined) return;
  const files = receipt.files
    .filter((file) => !dropped.has(file.path))
    // The receipt hashes the manifest too: it just changed, so its claim follows.
    .map((file) => (file.path === INSTALL_MANIFEST_PATH && manifestDigest !== undefined
      ? { ...file, sha256: manifestDigest }
      : file));
  const target = join(root, ...INSTALL_RECEIPT_PATH.split('/'));
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, encodeReceipt({ ...receipt, files }));
}
