// The help text is the CLI's front door. The audit (issue #69) found it named
// the core plugin `void` (real: `harness`). These invariants keep it honest
// against the single source of truth in marketplace.ts.

import { describe, expect, it, vi } from 'vitest';
import { PRODUCT_IDENTITY } from '@voidcorp/hook-runner';
import { printHelp } from './help.js';
import { CORE_PLUGIN_NAME } from '../lib/marketplace.js';

function capture(): string {
  let out = '';
  const spy = vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    out += String(chunk);
    return true;
  });
  printHelp();
  spy.mockRestore();
  return out;
}

describe('printHelp', () => {
  it('names the core plugin harness, never the stale `void`', () => {
    const out = capture();
    expect(out).toContain(CORE_PLUGIN_NAME);
    // The core row must not be labelled `void ` (the pre-#69 bug).
    expect(out).not.toMatch(/^\s*void\s+core/m);
  });

  it('offers no pack: the whole catalogue installs', () => {
    const out = capture();
    expect(out).not.toMatch(/--pack\b|harness-[a-z]+/);
    expect(out).not.toMatch(/^\s+(?:add|remove|list)\s/m);
  });

  it('leads with the public account-free npx install (supersedes marketplace-only, 2026-07-21)', () => {
    // Distribution is now public MIT, npx-primary; the CLI is the consumer entry point.
    expect(capture()).toContain(`npx ${PRODUCT_IDENTITY.packageName} init`);
  });

  it('points at the self-hosted marketplace repo as the optional secondary channel', () => {
    expect(capture()).toContain(PRODUCT_IDENTITY.repositorySlug);
  });

  it('omits the retired decisions command from public help', () => {
    expect(capture()).not.toContain('decisions <sub>');
    expect(capture()).not.toContain('decisions new');
  });

  it('exposes the local mission evidence lifecycle', () => {
    expect(capture()).toContain('mission <sub>');
  });

  it('exposes isolated source dogfooding', () => {
    expect(capture()).toContain('self-host <sync|doctor>');
  });

  it('lists no autopilot command: the loop runs on its skill', () => {
    const out = capture();
    expect(out).not.toContain('autopilot [sub]');
    // A retired name is a signpost reachable by typing it, not an entry in
    // the reference: listing it would advertise a command that always fails.
    expect(out).not.toContain('backlog-autopilot');
  });
});
