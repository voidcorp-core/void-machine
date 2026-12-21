// Zod schema for .void/config.json — the single source of truth for the
// consumer config shape. doctor validates against it so a malformed paths /
// commands / stack / pin is reported at diagnosis time (with the offending JSON
// path) instead of silently breaking a hook later (audit 2026-07-09, issue #68).
//
// Grounded in the installed zod (v4): z.object strips unknown keys by default,
// so legacy configs with extra fields (such as the retired `packs` pin map)
// validate cleanly; safeParse().error.issues
// each carry a `.path` array we render as a dotted JSON path.

import { z } from 'zod';
import { autopilotAuthoritySchema } from './autopilot/config.js';

// A dependency pin: an optional caret/tilde in front of a semver core, with an
// optional prerelease/build tail. Matches what init/add write (`^0.14.0`).
const semverRange = z
  .string()
  .regex(/^[\^~]?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/, 'not a semver range (e.g. ^0.14.0)');

// Every field is optional so a legacy or partial config is tolerated; what is
// PRESENT is type-checked. `core` must be a semver range; `paths` values
// are strings. Commands use argv arrays in v3; legacy shell strings remain
// readable for one migration window and are surfaced as warnings.
const command = z
  .unknown()
  .superRefine((value, context) => {
    if (typeof value === 'string') return;
    if (!Array.isArray(value)) {
      context.addIssue({
        code: 'custom',
        message: 'command must be an argv array or a legacy shell string',
      });
      return;
    }
    if (value.length === 0) {
      context.addIssue({ code: 'custom', message: 'command argv must not be empty' });
    }
    value.forEach((argument, index) => {
      if (typeof argument !== 'string') {
        context.addIssue({
          code: 'custom',
          path: [index],
          message: 'command argument must be a string',
        });
      }
    });
  })
  .transform((value) => value as string | string[]);

export const configSchema = z.object({
  autopilot: autopilotAuthoritySchema.optional(),
  core: semverRange.optional(),
  stack: z
    .object({
      packageManager: z.string(),
      testRunner: z.string(),
      e2eRunner: z.string(),
      mutationRunner: z.string().optional(),
    })
    .optional(),
  // A glob, or several: business logic legitimately lives in more than one root
  // (apps/ and packages/ both), and one string could only ever name one of them.
  paths: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  commands: z.record(z.string(), command).optional(),
  modes: z.record(z.string(), z.string()).optional(),
  context: z
    .object({
      windowTokens: z.number().int().positive().optional(),
    })
    .optional(),
});

export type VoidConfig = z.infer<typeof configSchema>;

export interface ConfigValidation {
  readonly ok: boolean;
  /** One human line per problem, each prefixed with the offending JSON path. */
  readonly issues: readonly string[];
  /** Valid but deprecated shapes that should be migrated. */
  readonly warnings: readonly string[];
}

/** Render a zod issue path (["paths","business"]) as `paths.business`, `(root)` when empty. */
function formatPath(path: ReadonlyArray<PropertyKey>): string {
  return path.length === 0 ? '(root)' : path.map(String).join('.');
}

/**
 * Validate an already-parsed config object. Returns every problem with its JSON
 * path so the user can find it; never throws.
 */
export function validateConfig(raw: unknown): ConfigValidation {
  const result = configSchema.safeParse(raw);
  const warnings = legacyCommandWarnings(raw);
  if (result.success) return { ok: true, issues: [], warnings };
  const issues = result.error.issues.map((issue) => `${formatPath(issue.path)}: ${issue.message}`);
  return { ok: false, issues, warnings };
}

function legacyCommandWarnings(raw: unknown): string[] {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return [];
  const commands = (raw as Record<string, unknown>)['commands'];
  if (typeof commands !== 'object' || commands === null || Array.isArray(commands)) return [];
  return Object.entries(commands)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([name]) =>
      `commands.${name}: legacy shell string; migrate to argv, e.g. ["pnpm","test"]`,
    );
}
