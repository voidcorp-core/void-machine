import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-observability/SKILL.md', import.meta.url), 'utf8');
const skill = raw.replace(/\s+/g, ' ');
/** Whole sentences, so a negation or a dropped clause cannot pass as a substring. */
const prose = raw.replace(/^#+ .*$/gm, '').replace(/^\s*- /gm, '').replace(/\s+/g, ' ');
const sentences = new Set(prose.split(/(?<=[.:;])\s+/));
const has = (sentence: string): void => expect(sentences).toContain(sentence);

describe('observability names exact tools and keeps its floor', () => {
  it('keeps its sections, so a heading cannot invert the list under it', () => {
    expect([...raw.matchAll(/^## (.+)$/gm)].map((m) => m[1])).toEqual([
      'Logs', 'Traces', 'Errors', 'Never log', 'Sentry, when the project uses it', 'Measure',
    ]);
  });

  it('makes console calls a blocking lint error with narrow exemptions', () => {
    has('Make console calls in application code a linter error (Biome `suspicious/noConsole`, ESLint `no-console`).');
    has("Exempt only CLI output and the logger's transport, never a whole app or all tests.");
    has('Keep the error report when you replace a console call.');
    has('Use the standard levels only:');
  });

  it('keeps one W3C trace id across every hop', () => {
    has('Keep one trace id for the whole request, in W3C TraceContext (the OpenTelemetry default).');
    has('never mint a new one mid-request.');
  });

  it('logs a failure once and never swallows it', () => {
    has('Log the failure once, with context, then return a typed failure or rethrow.');
    has('Never swallow an error;');
  });

  it('never logs secrets, whole bodies or rows, and scrubs error text', () => {
    has('Passwords, tokens, API keys, session cookies, JWTs, LLM prompts or responses (log token counts and metadata), raw emails or phones in production.');
    has('Log named fields from an explicit allowlist, never a whole request body or database row.');
    has('Scrub secrets from error messages and stacks before logging:');
    expect(skill).toContain("`redact: ['password', 'token', 'apiKey', 'secret', 'authorization', '*.email', '*.phone']`");
  });

  it('configures Sentry redaction, anonymous users and trace sampling', () => {
    has('`beforeSend` redacts secrets and PII;');
    expect(prose).toContain('`beforeSend` redacts secrets and PII; `setUser({ id: hash(userId) })`;');
    has('`addBreadcrumb` at each business event;');
    has('fingerprint by error class and message hash.');
    has('`tracesSampleRate` 0.1 in production and 1.0 in development;');
  });

  it('leaves alerting and retention to their owners and stays within 3 KB', () => {
    has('Alerting policy and retention windows belong to operations and compliance, not to this skill.');
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(3072);
  });
});
