import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

// Payload decoding and project-root discovery, shared by the 8.x runner and the
// 9.0 secret guard. Kept free of product identity so the guard bundle ships none.
export const MAX_HOOK_INPUT_BYTES = 1024 * 1024;
// CI scans complete added artifacts, including bundled runtime assets. This is
// separate from runtime tool payloads and never permits truncating a scan.
export const MAX_CI_CONTENT_BYTES = 8 * 1024 * 1024;

/**
 * Why the payload was refused, rather than the bare code it used to carry.
 *
 * A NUL never reaches the `control-character` rule: this guard runs first,
 * because a NUL inside a JSON envelope is a parsing hazard before it is anything
 * else, and refusing here protects every rule at once. But refusing anonymously
 * left the author with a code and no idea what they had written -- and a NUL is
 * invisible, so there is nothing to see in the editor either.
 */
const BINARY_INPUT_MESSAGE =
  'HOOK_INPUT_BINARY: a NUL byte in the tool payload. A source file holding one is'
  + ' dropped from the project graph, and no diff shows it. A fixture that needs the'
  + ' byte builds it (String.fromCharCode(0), Buffer.concat) instead of holding it'
  + ' literally.';

function containsNul(value: unknown): boolean {
  if (typeof value === 'string') return value.includes('\u0000');
  if (Array.isArray(value)) return value.some((item) => containsNul(item));
  if (typeof value !== 'object' || value === null) return false;
  return Object.values(value).some((item) => containsNul(item));
}

export function parseHookText(input: Uint8Array): string {
  if (input.byteLength > MAX_HOOK_INPUT_BYTES) {
    throw new Error('HOOK_INPUT_TOO_LARGE');
  }
  return decodeText(input);
}

export function parseCiContent(input: Uint8Array): string {
  if (input.byteLength > MAX_CI_CONTENT_BYTES) throw new Error('CI_CONTENT_TOO_LARGE');
  return decodeText(input);
}

function decodeText(input: Uint8Array): string {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(input);
  if (text.includes('\u0000')) throw new Error(BINARY_INPUT_MESSAGE);
  return text;
}

export function parseHookPayload(input: Uint8Array): unknown {
  const text = parseHookText(input);
  const parsed: unknown = JSON.parse(text);
  if (containsNul(parsed)) throw new Error(BINARY_INPUT_MESSAGE);
  return parsed;
}

function physicalPath(path: string): string {
  const absolute = resolve(path);
  let existing = absolute;
  const suffix: string[] = [];
  while (true) {
    try {
      return join(realpathSync(existing), ...suffix);
    } catch {
      const parent = dirname(existing);
      if (parent === existing) return absolute;
      suffix.unshift(basename(existing));
      existing = parent;
    }
  }
}

export function discoverProjectRoot(start: string): string {
  let current = physicalPath(start);
  while (true) {
    if (
      existsSync(join(current, '.void', 'config.json'))
      || existsSync(join(current, '.git'))
    ) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) return physicalPath(start);
    current = parent;
  }
}
