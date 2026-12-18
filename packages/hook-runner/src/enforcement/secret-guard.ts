import { secretContent } from '../rules/secret-content.js';
import { secretPathReason } from '../rules/secret-path.js';
import { allow, block } from '../rules/verdict.js';
import type { AgentRuntime } from '../runtime-input.js';
import { normalizeReadCall, normalizeToolCall } from './normalize.js';
import { type Refusal, refusal } from './refusal.js';
import { secretRead } from './secret-read.js';
import { isShellTool } from './shell-reads.js';
import { shellWriteTargets } from './shell-writes.js';
import type { RuleVerdict } from './types.js';

const FILE_WRITE_TOOLS = new Set(['Edit', 'MultiEdit', 'Write', 'apply_patch']);

/**
 * The 9.0 agent hook: one verdict over reading a secret file, writing one, and
 * writing secret-looking content. The rules are the 8.x ones, unchanged; the
 * lockfile, Git metadata and harness-asset protections move to Git and CI.
 */
export function judgeSecretCall(rawInput: unknown, root: string): RuleVerdict {
  const reads = normalizeReadCall(rawInput, root);
  const read = secretRead(reads, reads.cwd);
  if (!read.allow) return read;
  const call = normalizeToolCall(rawInput);
  const shell = isShellTool(call.tool);
  if (!shell && !FILE_WRITE_TOOLS.has(call.tool)) return allow();
  const shellTargets = shell ? shellWriteTargets(call.command) : [];
  for (const edit of call.edits) {
    const reason = secretPathReason(edit.path, shellTargets.includes(edit.path));
    if (reason !== undefined) {
      return block('SECRET_FILE_WRITE', `refusing to write ${edit.path}`, [`${edit.path}: ${reason}`]);
    }
  }
  return secretContent(call.edits);
}

/** The refusal text names paths and line numbers, never the content it judged. */
export function secretGuardOutput(verdict: RuleVerdict, agentRuntime: AgentRuntime): Refusal | undefined {
  if (verdict.allow) return undefined;
  const evidence = verdict.evidence.map((item) => `\n- ${item}`).join('');
  return refusal(agentRuntime, `${verdict.code}: ${verdict.message} (doctrine: void-security)${evidence}\n`);
}
