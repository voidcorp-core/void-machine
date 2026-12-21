import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const skills = new URL('../../packages/core/src/skills/', import.meta.url);
const security = readFileSync(new URL('void-security/SKILL.md', skills), 'utf8');
const observability = readFileSync(new URL('void-observability/SKILL.md', skills), 'utf8');
const sentencesOf = (text: string): string[] =>
  text
    .replace(/^#+ .*$/gm, '')
    .replace(/^\s*- /gm, '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.;])\s+/);

/**
 * Every sentence of the three sections, in order, under its heading. A rule cannot be dropped,
 * negated, weakened or moved without changing this map in the same commit, where review sees it.
 */
const SERVER_RULES: Record<string, string[]> = {
  'Public entry points': [
    'A function the browser can call, such as a server action, a route handler or an RPC procedure, is a public endpoint even when the caller uses types.',
    'Parse its arguments, authenticate, authorize the actual resource and tenant, apply its limit, then act.',
    'A supplied user id, a hidden field or a bound argument proves nothing.',
    'Decide explicitly whether unknown fields are stripped or rejected.',
    'Read repeated form fields as a list;',
    'converting a whole form to an object keeps one value.',
    "Return only what the client may see: expected failures as the typed result, unexpected ones to the framework's error handling.",
    'A serializer that accepts a value does not authorize disclosing it.',
    "Prove invalid input, missing permission, another tenant's resource, limit denial and success;",
    'a refused request performs no effect.',
  ],
  'Configuration': [
    'Classify each variable as server-only or deliberately public.',
    'A public prefix is an exposure decision, never a way to reach a secret from a component.',
    "Mark a value required from the operation's real needs;",
    'an optional value has a defined absence path, and a default never hides a missing secret.',
    'Validate before the first dependent operation, at the moment the value is needed: build, start or request.',
    'Parsing at import proves a startup failure only if startup runs that import.',
    'Expose separate server and client configuration modules and keep server exports out of the client import graph, barrels included.',
    'The framework build proves that separation;',
    'a runtime branch or a cast does not.',
    'A public value inlined at build stays fixed when the same build is promoted to another environment.',
  ],
  'Abuse limits': [
    "Use the project's existing limiter.",
    'Name what a limit protects and size it from legitimate traffic and cost;',
    'no threshold is universal.',
    'Key it on a verified principal and the action scope, and decide deliberately which budgets are shared.',
    "An IP limit uses the deployment's trusted proxy contract;",
    'the first forwarded address is not an identity, and shared networks limit what an IP quota proves.',
    'With combined limits, refuse when any limit denies;',
    'separate calls are not one atomic reservation.',
    'Treat denial, provider failure and provider timeout as distinct outcomes and decide for each whether work proceeds;',
    'never read permission from a success-looking response.',
    'Answer with a stable denial and retry outcome, such as HTTP 429 with retry metadata, and never reveal whether an account exists.',
    'Prove allowed then denied, distinct principals, combined denial and the chosen failure outcomes, with no protected effect on denial.',
    'A test double proves the local decision, not the distributed backend.',
    'Framework specifics for these three sections are in `references/stack-examples.md`;',
    'read it when the changed paths match.',
  ],
};

const INSTRUMENTATION = [
  'Initialize instrumentation once per server instance.',
  'Give each error one capturing owner so it is not reported twice.',
  'Prove wiring by provoking one error;',
  'a matching callback type proves no delivery.',
  'Framework specifics are in `references/stack-examples.md`.',
];

describe('security carries the server pitfalls of the retired packs, without a framework name', () => {
  const rules = security.slice(security.indexOf('## Public entry points'), security.indexOf('## SQL, authentication and cookies'));

  it('places the three sections before SQL and authentication', () => {
    const headings = [...security.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    const at = headings.indexOf('Public entry points');
    expect(headings.slice(at, at + 4)).toEqual([
      'Public entry points',
      'Configuration',
      'Abuse limits',
      'SQL, authentication and cookies',
    ]);
    expect(rules).not.toMatch(/\b(Next|React|Zod|Upstash|Expo)\b/);
  });

  it('states exactly the reviewed rules', () => {
    expect(
      Object.fromEntries(
        rules
          .split(/^## /m)
          .slice(1)
          .map((part) => {
            const [heading = '', ...body] = part.split('\n');
            return [heading, sentencesOf(body.join('\n'))] as const;
          }),
      ),
    ).toEqual(SERVER_RULES);
  });

  it('wires instrumentation once and proves delivery', () => {
    const start = observability.indexOf('Initialize instrumentation');
    expect(sentencesOf(observability.slice(start, observability.indexOf('\n\n', start)))).toEqual(INSTRUMENTATION);
  });

  it('ships the stack references both skills point to', () => {
    for (const skill of ['void-security', 'void-observability']) {
      expect(existsSync(new URL(`${skill}/references/stack-examples.md`, skills)), skill).toBe(true);
    }
    const reference = readFileSync(new URL('void-security/references/stack-examples.md', skills), 'utf8');
    expect(reference).toContain('`redirect()` throws to complete navigation;');
    expect(reference).toContain('On timeout it can return `success: true` with a `reason`;');
  });
});
