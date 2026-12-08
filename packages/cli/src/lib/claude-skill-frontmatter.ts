// Claude Code execution fields for an installed skill.
//
// A source SKILL.md carries only the Agent Skills specification fields, so it
// stays portable. A skill that should run in a forked Claude subagent declares
// it in its harness.yaml `claude:` block, and only the Claude copy receives the
// fields. Codex, the plugin channel and exports read the source unchanged.

export interface ClaudeExecution {
  readonly context: 'fork';
  readonly agent?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The Claude execution a parsed harness.yaml declares, or undefined when it declares none. */
export function claudeExecution(meta: Record<string, unknown>): ClaudeExecution | undefined {
  const block = meta.claude;
  if (!isRecord(block) || block.context !== 'fork') return undefined;
  return typeof block.agent === 'string' && block.agent.length > 0
    ? { context: 'fork', agent: block.agent }
    : { context: 'fork' };
}

/** Append the execution fields at the end of the leading frontmatter. Text without frontmatter is returned as is. */
export function withClaudeExecution(markdown: string, execution: ClaudeExecution): string {
  const match = /^---\r?\n[\s\S]*?\r?\n(?=---\r?\n)/.exec(markdown);
  if (match === null) return markdown;
  const newline = match[0].endsWith('\r\n') ? '\r\n' : '\n';
  const fields = [`context: ${execution.context}`, ...(execution.agent === undefined ? [] : [`agent: ${execution.agent}`])];
  return `${match[0]}${fields.map((field) => `${field}${newline}`).join('')}${markdown.slice(match[0].length)}`;
}
