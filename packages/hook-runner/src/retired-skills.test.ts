import type { Dirent } from 'node:fs';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { RETIRED_SKILLS, wasEverOurs } from './retired-skills.js';

/** The skills this repository actually ships today: the core catalogue, the only one. */
function shippedSkills(): ReadonlySet<string> {
  const packages = join(fileURLToPath(import.meta.url), '..', '..', '..');
  const entries: Dirent[] = readdirSync(join(packages, 'core', 'src', 'skills'), { withFileTypes: true });
  return new Set(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name));
}

describe('the retired-name register', () => {
  it.each([
    ['context-management', 'void-checkpoint'],
    ['context', 'void-checkpoint'],
    ['void-context', 'void-checkpoint'],
    ['typescript-strict', 'void-functional'],
    ['void-typescript-strict', 'void-functional'],
    ['commit-discipline', 'void-implement'],
    ['void-commit-discipline', 'void-implement'],
    ['security-guidance', 'void-security'],
    ['security-audit', 'void-security'],
    ['void-security-guidance', 'void-security'],
    ['void-security-audit', 'void-security'],
    ['accessibility-check', 'void-accessibility'],
    ['void-accessibility-check', 'void-accessibility'],
    ['service-package', 'void-architecture'],
    ['void-service-package', 'void-architecture'],
    ['drizzle-migration-safe', 'void-migrations'],
    ['void-drizzle-migration-safe', 'void-migrations'],
    ['background-job-pattern', 'void-async-safety'],
    ['void-background-job-pattern', 'void-async-safety'],
    ['webhook-handler-pattern', 'void-async-safety'],
    ['void-webhook-handler-pattern', 'void-async-safety'],
    ['testing-server-modules', 'void-tdd'],
    ['void-testing-server-modules', 'void-tdd'],
    ['void-testing', 'void-tdd'],
    ['void-dependency-direction', 'void-architecture'],
    ['package-extraction', 'void-architecture'],
    ['void-turbo-pipeline-tuning', 'void-release'],
    ['void-expo-config-plugins', 'void-release'],
    ['void-cache-component-pattern', 'void-ui-architecture'],
    ['route-group-decision', 'void-ui-architecture'],
    ['void-instrumentation-setup', 'void-observability'],
    ['void-server-action', 'void-security'],
    ['env-validation', 'void-security'],
  ])(
    'resolves %s directly to %s', (name, replacement) => {
      expect(wasEverOurs(name)).toBe(true);
      expect(RETIRED_SKILLS[name]).toBe(replacement);
    },
  );

  it('points every retired name at a skill that is still shipped', () => {
    // The register rots the day a replacement is itself renamed, and it rots in
    // silence: the check would go on printing a remedy naming a skill nobody can
    // invoke either. Read from the shipped skills rather than from a second list,
    // so the assertion cannot drift the way the thing it guards would.
    const shipped = shippedSkills();

    const dangling = Object.entries(RETIRED_SKILLS)
      .filter(([, replacement]) => replacement !== undefined && !shipped.has(replacement))
      .map(([name, replacement]) => `${name} -> ${String(replacement)}`);

    expect(dangling).toEqual([]);
  });

  it('never lists a name that is still shipped under that very name', () => {
    // A live skill listed here would be reported retired the moment someone
    // invoked it, which is the exact opposite of what the register is for.
    const shipped = shippedSkills();

    expect(Object.keys(RETIRED_SKILLS).filter((name) => shipped.has(name))).toEqual([]);
  });

  it.each(['install-prompt-ux', 'void-manifest-checklist', 'void-offline-first-mutation', 'service-worker-strategy'])(
    'records the PWA skill %s as ours, retired without a successor', (name) => {
      expect(wasEverOurs(name)).toBe(true);
      expect(RETIRED_SKILLS[name]).toBeUndefined();
    },
  );

  it('answers for a name it carries and declines every other', () => {
    expect(wasEverOurs('session-handoff')).toBe(true);
    expect(wasEverOurs('defuddle')).toBe(false);
  });
});
