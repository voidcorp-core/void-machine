import { controlCharacter } from '../rules/control-character.js';
import { dangerousCommand } from '../rules/dangerous-command.js';
import { protectedFile } from '../rules/protected-file.js';
import { secretContent } from '../rules/secret-content.js';
import { allow } from '../rules/verdict.js';
import { normalizeReadCall, normalizeToolCall } from './normalize.js';
import { secretRead } from './secret-read.js';
import { shellWriteTargets } from './shell-writes.js';
import type {
  RuleVerdict,
} from './types.js';
import { productSetting } from '../identity.js';
import { MAX_CI_CONTENT_BYTES, MAX_HOOK_INPUT_BYTES } from './hook-input.js';

export {
  discoverProjectRoot,
  MAX_CI_CONTENT_BYTES,
  MAX_HOOK_INPUT_BYTES,
  parseCiContent,
  parseHookPayload,
  parseHookText,
} from './hook-input.js';

export type RuleName =
  | 'control-character'
  | 'dangerous-command'
  | 'protected-file'
  | 'secret-content';

export interface EvaluateRuleOptions {
  readonly root: string;
  /** CI judges the checked-out final file; pre-write hooks reconstruct tool intent. */
  readonly source?: 'tool-input' | 'checked-out';
  readonly env?: Readonly<Record<string, string | undefined>>;
}

/** Shared defaults for fresh project configuration. */
export const DEFAULT_PROJECT_PATHS = {
  business: ['src/**', 'apps/*/src/**'],
  tests: ['src/**/*.test.{ts,tsx}', 'apps/*/src/**/*.test.{ts,tsx}'],
  spikes: ['scripts/spike-*', 'apps/*/scripts/spike-*'],
  serverActions: ['src/app/(api|actions)/**', 'apps/*/src/app/(api|actions)/**'],
  contracts: ['src/lib/contracts/**', 'apps/*/src/lib/contracts/**'],
  e2e: ['tests/e2e/**', 'apps/*/tests/e2e/**'],
} as const;

export function evaluateRule(
  rule: RuleName,
  rawInput: unknown,
  options: EvaluateRuleOptions,
): RuleVerdict {
  const call = normalizeToolCall(rawInput,
    options.source === 'checked-out' ? MAX_CI_CONTENT_BYTES : MAX_HOOK_INPUT_BYTES);
  const env = options.env ?? process.env;
  if (rule === 'protected-file' && options.source !== 'checked-out') {
    const reads = normalizeReadCall(rawInput, options.root);
    const verdict = secretRead(reads, reads.cwd);
    if (!verdict.allow) return verdict;
  }
  if (rule === 'dangerous-command') {
    if (call.tool !== 'Bash' && call.tool !== 'shell') return allow();
    if (productSetting(env, 'ALLOW_DANGEROUS') === '1') return allow('OVERRIDE', 'one-shot override');
    return dangerousCommand(call.command);
  }
  if (
    call.tool !== 'Edit'
    && call.tool !== 'Write'
    && call.tool !== 'apply_patch'
    && call.tool !== 'Bash'
    && call.tool !== 'shell'
  ) {
    return allow();
  }
  if (rule === 'protected-file') {
    if (productSetting(env, 'ALLOW_SECRET_EDIT') === '1') return allow('OVERRIDE', 'one-shot override');
    // Exclusive manifest ownership prohibits tool writes, not reviewed installer commits.
    // Committed diffs still receive lexical protected-path and content checks.
    const ownership = options.source === 'checked-out' ? {} : { root: options.root };
    const shellWritePaths = call.tool === 'Bash' || call.tool === 'shell'
      ? shellWriteTargets(call.command) : [];
    return protectedFile(call.edits.map((edit) => edit.path), { ...ownership, shellWritePaths });
  }
  if (rule === 'secret-content') return secretContent(call.edits);
  // Judged on the raw edits, like secrets and protected files: a NUL byte is
  // damage wherever it lands, and narrowing to the project's business paths
  // would have missed both of the two that reached committed source.
  if (rule === 'control-character') return controlCharacter(call.edits);
  rule satisfies never;
  throw new Error('UNKNOWN_ENFORCEMENT_RULE');
}
