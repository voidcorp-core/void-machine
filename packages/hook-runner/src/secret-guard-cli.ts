// Entry of the bundled secret guard shipped in void-security/scripts. The hook
// command ends with the runtime name, `claude` or `codex`; it is the last
// argument whether the bundle runs directly or through the fixed loader.
import { refusal } from './enforcement/refusal.js';
import { discoverProjectRoot, MAX_HOOK_INPUT_BYTES, parseHookPayload } from './enforcement/hook-input.js';
import { judgeSecretCall, secretGuardOutput } from './enforcement/secret-guard.js';
import type { AgentRuntime } from './runtime-input.js';

const last = process.argv.at(-1);
const agentRuntime: AgentRuntime = last === 'claude' || last === 'codex' ? last : 'unknown';

async function readStdin(): Promise<Uint8Array> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    const bytes = Buffer.from(chunk as Uint8Array);
    size += bytes.byteLength;
    if (size > MAX_HOOK_INPUT_BYTES) throw new Error('HOOK_INPUT_TOO_LARGE');
    chunks.push(bytes);
  }
  return Buffer.concat(chunks);
}

function emit(output: { readonly stdout: string; readonly stderr: string; readonly exitCode: 0 | 2 }): void {
  if (output.stderr !== '') process.stderr.write(output.stderr);
  if (output.stdout !== '') process.stdout.write(output.stdout);
  process.exitCode = output.exitCode;
}

try {
  const verdict = judgeSecretCall(parseHookPayload(await readStdin()), discoverProjectRoot(process.cwd()));
  const output = secretGuardOutput(verdict, agentRuntime);
  if (output !== undefined) emit(output);
} catch (error) {
  // Fail closed: an input the guard cannot judge is refused, never allowed. The
  // reason is a fixed code: a parser's message can quote the payload it read.
  const message = error instanceof Error ? error.message : '';
  const code = error instanceof SyntaxError ? 'INVALID_JSON'
    : /^[A-Z][A-Z_]+(?::|$)/.test(message) ? message.split(':')[0] : 'INVALID_INPUT';
  emit(refusal(agentRuntime, `SECRET_GUARD_FAILED: ${code}\n`));
}
