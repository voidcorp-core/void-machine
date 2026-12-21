// What an installation made before the stack packs retired (adr:64d81199) still
// carries, and its removal. The rule: delete only what the harness can prove it
// installed, and keep its records consistent.
//   - The `packs` pin map in .void/config.json is the harness's own field.
//   - The six retired stack plugins are removed from settings only while the
//     `voidcorp` marketplace points at the official repository; a private source
//     may still list them, so they stay and are reported.
//   - A retired pack skill file is removed only when the install receipt (bytes
//     and mode) or the install manifest (bytes) records it and it is unchanged.
//     A file no record lists, a modified one, or one reached through a symlink
//     stays; its folder is reported for the person to remove.
//   - The records drop every retired pack path first, atomically; files are
//     deleted only once both records are written. A record that cannot be
//     written deletes nothing; a file that then fails to delete is a leftover.
// `update` removes; `check` and `doctor` report what remains.

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { lstat, readFile, realpath, stat, unlink, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { voidReadPath } from '@voidcorp/hook-runner';
import { buildInstallManifest, INSTALL_MANIFEST_PATH, readInstallManifest } from './install-manifest.js';
import { enabledPluginsKey, MARKETPLACE_NAME, RETIRED_PACK_PLUGINS } from './marketplace.js';
import { encodeReceipt, pruneEmptyParents, readInstallReceipt } from './receipts.js';
import { inspectSettings, settingsPathFor, voidcorpIsOfficial, writeSettings } from './settings.js';
import { atomicWrite } from './transaction.js';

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

/**
 * The real location of a recorded path, only when every component below the
 * project's real root is a real directory and the last one a regular file.
 * A symlink anywhere on the way points at something the harness never wrote.
 */
async function ownedLocation(root: string, path: string): Promise<string | undefined> {
  try {
    const realRoot = await realpath(root);
    const parts = path.split('/');
    let cursor = realRoot;
    for (const [index, part] of parts.entries()) {
      cursor = join(cursor, part);
      const info = await lstat(cursor);
      const last = index === parts.length - 1;
      if (info.isSymbolicLink() || (last ? !info.isFile() : !info.isDirectory())) return undefined;
    }
    const real = await realpath(cursor);
    return real === cursor && real.startsWith(`${realRoot}${sep}`) ? real : undefined;
  } catch {
    return undefined;
  }
}

/** A recorded file the harness can still prove it wrote: in place, regular, same bytes (and mode). */
async function unchanged(root: string, path: string, digest: string, mode: number | undefined): Promise<string | undefined> {
  const location = await ownedLocation(root, path);
  if (location === undefined) return undefined;
  try {
    const info = await lstat(location);
    if (mode !== undefined && (info.mode & 0o777) !== mode) return undefined;
    return sha256(await readFile(location)) === digest ? location : undefined;
  } catch {
    return undefined;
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
    if (await unchanged(root, path, record.sha256, record.mode) !== undefined) removable.push(path);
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
 * Remove what the harness can prove it owns. The receipt and the manifest are
 * rewritten first, so a failure there deletes nothing and a failed deletion
 * leaves an unrecorded file, reported as a leftover. Throws when a record
 * cannot be written. Returns the state left: only what the person decides.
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
  if (state.recorded.length > 0) {
    const records = await recordsFor(root, state.removable);
    await dropFromRecords(root, new Set(state.recorded));
    const realRoot = await realpath(root);
    for (const path of state.removable) {
      const record = records.get(path);
      // Proven again just before deleting: nothing may have moved since.
      const location = record && await unchanged(root, path, record.sha256, record.mode);
      if (location === undefined) continue;
      try {
        await unlink(location);
        await pruneEmptyParents(realRoot, location);
      } catch {
        // No longer recorded: the folder is reported as a leftover.
      }
    }
  }
  return observeLegacyPacks(root);
}

async function recordsFor(root: string, paths: readonly string[]): Promise<Map<string, { sha256: string; mode?: number }>> {
  const wanted = new Set(paths);
  const records = new Map<string, { sha256: string; mode?: number }>();
  for (const file of readInstallManifest(root)?.files ?? []) {
    if (wanted.has(file.path)) records.set(file.path, { sha256: file.sha256 });
  }
  for (const file of (await readInstallReceipt(root))?.files ?? []) {
    if (wanted.has(file.path)) records.set(file.path, { sha256: file.sha256, mode: file.mode });
  }
  return records;
}

async function modeOf(path: string): Promise<number> {
  try {
    return (await stat(path)).mode & 0o777;
  } catch {
    return 0o644;
  }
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
    const body = Buffer.from(`${JSON.stringify(next, null, 2)}\n`);
    const target = join(root, ...INSTALL_MANIFEST_PATH.split('/'));
    await atomicWrite(target, body, await modeOf(target));
    manifestDigest = sha256(body);
  }
  const receipt = await readInstallReceipt(root);
  if (receipt === undefined) return;
  const files = receipt.files
    .filter((file) => !dropped.has(file.path))
    // The receipt hashes the manifest too: it just changed, so its claim follows.
    .map((file) => (file.path === INSTALL_MANIFEST_PATH && manifestDigest !== undefined
      ? { ...file, sha256: manifestDigest }
      : file));
  // Written where it was read: an older layout keeps its receipt in place.
  const target = voidReadPath(root, 'receipts', 'install-v1.json');
  await atomicWrite(target, Buffer.from(encodeReceipt({ ...receipt, files })), await modeOf(target));
}
