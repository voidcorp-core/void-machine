import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-observability/SKILL.md', import.meta.url), 'utf8');
const skill = raw.replace(/\s+/g, ' ');
const sentences = new Set(skill.split(/(?<=\.)\s+/));

describe('observability names exact tools and keeps its floor', () => {
  it('makes console calls a blocking lint error with narrow exemptions', () => {
    expect(skill).toContain('Make console calls in application code a linter error (Biome `suspicious/noConsole`, ESLint `no-console`).');
    expect(sentences).toContain('Exempt only CLI output and the logger\'s transport, never a whole app or all tests.');
  });

  it('propagates W3C trace context and never swallows an error', () => {
    expect(skill).toContain('in W3C TraceContext (the OpenTelemetry default)');
    expect(sentences).toContain('Never swallow an error; logging alone recovers nothing.');
  });

  it('never logs secrets or PII and redacts at serialization', () => {
    const never = skill.slice(skill.indexOf('## Never log'), skill.indexOf('## Measure'));
    for (const item of ['Passwords', 'tokens', 'API keys', 'session cookies', 'JWTs', 'LLM prompts', 'raw emails']) {
      expect(never).toContain(item);
    }
    expect(never).toContain("redact: ['password', 'token', 'apiKey', 'secret', 'authorization', '*.email', '*.phone']");
  });

  it('stays within the 3 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(3072);
  });
});
