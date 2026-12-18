import type { AgentRuntime } from '../runtime-input.js';

export interface Refusal {
  readonly stdout: string;
  readonly stderr: string;
  readonly exitCode: 0 | 2;
}

/**
 * Refuse the tool call in the channel the runtime reads. Claude Code takes exit
 * 2 with the reason on stderr. Codex runs a hook through the session shell, and
 * PowerShell, its default on Windows, turns any non-zero native exit into 1,
 * which Codex treats as a failed hook and lets the call through. Exit 0 is the
 * only status every shell carries, so Codex gets its documented PreToolUse
 * denial on stdout instead, escaped to ASCII so no console code page can
 * corrupt it on the way.
 */
export function refusal(agentRuntime: AgentRuntime, reason: string): Refusal {
  if (agentRuntime !== 'codex') return { stdout: '', stderr: reason, exitCode: 2 };
  const denial = JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason.trimEnd(),
    },
  }).replace(
    /[\u007f-￿]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
  return { stdout: `${denial}\n`, stderr: '', exitCode: 0 };
}
