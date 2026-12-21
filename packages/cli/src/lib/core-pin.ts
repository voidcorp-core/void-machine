// Pure pin policy over .void/config.json, used by `update`. The whole catalogue
// ships as one plugin, so `core` is the only pin. The command keeps the fs
// read/write; this module only computes.

import { CORE_PLUGIN_NAME } from './marketplace.js';
import { compareVersions, normalizeVersion } from './version.js';

export type PinConfig = { core?: string } & Record<string, unknown>;

export interface PinBump {
  readonly name: string;
  readonly from: string;
  readonly to: string;
}

/**
 * Whether the core pin moves when the harness advances to `head`, and the
 * resulting config. Every other field, including opaque authority, is kept as is.
 */
export function computePinBumps(config: PinConfig, head: string): { changes: PinBump[]; next: PinConfig } {
  if (config.core === undefined || compareVersions(normalizeVersion(config.core), head) === 0) {
    return { changes: [], next: config };
  }
  return {
    changes: [{ name: CORE_PLUGIN_NAME, from: normalizeVersion(config.core), to: head }],
    next: { ...config, core: `^${head}` },
  };
}
