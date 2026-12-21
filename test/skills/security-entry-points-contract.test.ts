import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const skills = new URL('../../packages/core/src/skills/', import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, skills), 'utf8');
const security = read('void-security/SKILL.md');
const observability = read('void-observability/SKILL.md');
const between = (text: string, from: string, to: string): string => text.slice(text.indexOf(from), text.indexOf(to));
/** Line breaks between words become one space; a code span keeps its exact text, even across lines. */
const sentencesOf = (text: string): string[] =>
  text
    .replace(/^[ \t]*- /gm, '')
    .replace(/\*\*/g, '')
    .replace(/`[^`]*`|(?:\n[ \t]*)+/g, (match) => (match.startsWith('`') ? match : ' '))
    .trim()
    .split(/(?<=[.;]) /);
/**
 * Each section as a heading and its sentences, in order, after the text before the first section
 * under the empty heading. A list, not a map: a repeated or empty heading cannot hide another
 * section. Deeper headings stay inside the sentences, so a rule cannot be relabelled.
 */
const sectionsOf = (text: string): Array<readonly [string, string[]]> => {
  const [preamble = '', ...parts] = text.split(/^## /m);
  const sections = parts.map((part) => {
    const [heading = '', ...body] = part.split('\n');
    return [heading, sentencesOf(body.join('\n'))] as const;
  });
  return preamble.trim() === '' ? sections : [['', sentencesOf(preamble)] as const, ...sections];
};

/*
 * Every sentence below is pinned, in order, under its heading. A rule or a framework fact cannot
 * be dropped, negated, weakened or moved without changing these maps in the same commit.
 */
const SERVER_RULES: Record<string, string[]> = {
  'Public entry points': [
    'A function the browser can call, such as a server action, a route handler or an RPC procedure, is a public endpoint even when the caller uses types.',
    'Parse its arguments.',
    'For private work, authenticate and authorize the actual resource and tenant.',
    'Apply its limit, then act.',
    'An endpoint open to anonymous callers, such as sign-up or contact, is a deliberate decision, not a missing check.',
    'A supplied user id, a hidden field or a bound argument proves nothing.',
    'Decide explicitly whether unknown fields are stripped or rejected.',
    'Read repeated form fields as a list;',
    'converting a whole form to an object keeps one value, so do it only when every field has a single value.',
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
    'Expose to the client only the public values the build uses.',
    'A public value inlined at build stays fixed when the same build is promoted to another environment.',
    'Prove the schema with a valid minimum configuration, a missing required value and an absent optional value, and exercise the real start path before claiming a startup failure.',
  ],
  'Abuse limits': [
    "Use the project's existing limiter.",
    'Name what a limit protects and size it from legitimate traffic and cost;',
    'no threshold is universal.',
    "Decide the acceptable burst and sustained rate from the limiter's actual algorithm.",
    'Key it on a verified principal and the action scope, and decide deliberately which budgets are shared.',
    "An IP limit uses the deployment's trusted proxy contract;",
    'the first forwarded address is not an identity, and shared networks limit what an IP quota proves.',
    'Define the outcome when the address is missing or untrusted.',
    'A quota keyed on one webhook source can penalize every tenant receiving its events.',
    'With combined limits, refuse when any limit denies;',
    'separate calls are not one atomic reservation.',
    'A denial refuses the work.',
    'Treat provider failure and provider timeout as distinct outcomes and decide for each whether work proceeds;',
    'never read permission from a success-looking response.',
    'Answer with a stable denial and retry outcome, such as HTTP 429 with retry metadata, and never reveal whether an account exists.',
    'Prove allowed then denied, distinct principals, combined denial and the chosen failure outcomes, with no protected effect on denial.',
    'A test double proves the local decision, not the distributed backend.',
    'Framework specifics for these three sections are in `references/stack-examples.md`;',
    'read it when the changed paths match.',
  ],
};

const ERRORS: Record<string, string[]> = {
  'Errors': [
    'Catch at the boundary that owns the diagnosis, usually the adapter.',
    'Log the failure once, with context, then return a typed failure or rethrow.',
    'Never swallow an error;',
    'logging alone recovers nothing.',
    "On the client, an error boundary reports to the project's error tracker.",
    'Initialize instrumentation once per server instance.',
    'Give each error one capturing owner so it is not reported twice.',
    'Prove wiring by provoking an error on the changed path and checking the payload received;',
    'a matching callback type proves nothing.',
    'Specifics: `references/stack-examples.md`.',
  ],
};

const SECURITY_STACK: Record<string, string[]> = {
  '': [
    '# Stack examples for void-security Facts checked against the versions named;',
    'recheck the installed version before relying on one.',
  ],
  'Server actions (React Server Functions, Next.js 16.5)': [
    'Browser-callable arguments are untrusted even with TypeScript.',
    'Keep actions at the application edge, such as `apps/<app>/src/actions/`;',
    'shared packages own services, not action entry points.',
    'Zod objects strip unknown keys by default.',
    'To reject them, use `z.strictObject()` in Zod 4;',
    '`.strict()` is the deprecated Zod 3 form and Zod Mini lacks it.',
    '`formData.getAll(name)` keeps repeated fields;',
    '`Object.fromEntries(formData)` keeps one.',
    'Account for framework metadata fields when choosing what to validate.',
    '`cookies()` and `headers()` are asynchronous in Next.js 16;',
    'await them and follow the real authentication SDK signature.',
    'The Server Function protocol is not JSON: React serializes `Date` and `BigInt`.',
    'Verify with the real build and a browser exchange;',
    'a mock handler or a JSON round trip proves nothing.',
    '`redirect()` throws to complete navigation;',
    'keep it outside a `catch` that would turn it into a failure.',
    'Navigation does not replace cache invalidation.',
  ],
  'Configuration (Next.js)': [
    'Import `server-only` in the server configuration module;',
    'the build then rejects a client import.',
    'Direct `process.env.NEXT_PUBLIC_*` reads are inlined at build;',
    'a dynamic property lookup is not.',
    'The inlined values stay fixed when the build is promoted.',
    'The Edge runtime can read environment variables;',
    'it is not limited to public ones.',
    'Use a runtime-specific server module when capabilities differ.',
    'The `no-process-env-in-app` hook catches some direct reads outside the configuration module.',
    'Its lexical scope proves neither full coverage nor correct runtime validation.',
  ],
  'Rate limits (Upstash Ratelimit)': [
    'The sliding window is approximate: it estimates the previous window and allows some burst.',
    'On timeout it can return `success: true` with a `reason`;',
    'inspect the installed SDK before using `success` as the decision.',
    'Upstash is an example, not a requirement;',
    'use the limiter the project already adopted.',
  ],
  'Sources': [
    'Next.js 16.5.0 docs (Server Actions, environment variables, `server-only`);',
    'React Server Functions reference;',
    'Upstash Ratelimit docs.',
    'Distilled from the retired pack-server skills.',
  ],
};

const OBSERVABILITY_STACK: Record<string, string[]> = {
  '': [
    '# Stack examples for void-observability Facts checked against the versions named;',
    'recheck the installed version before relying on one.',
  ],
  'Next.js 16.5 instrumentation': [
    'Place `instrumentation.ts` at the application root, or beside `app` inside `src`.',
    'Its `register` runs once per server instance.',
    'Branch on `process.env.NEXT_RUNTIME` before importing an SDK the current runtime cannot load;',
    'the OpenTelemetry NodeSDK needs Node.',
    'Cache Components adds its own runtime constraints.',
    '`onRequestError` reports server errors;',
    '`instrumentation-client` runs early browser setup.',
    "Compile against the chosen SDK's types and build for the real runtime.",
    'Then provoke one error on the changed path, server or browser, and check its arrival and permitted payload at the receiver.',
  ],
  'Sources': [
    'Next.js 16.5.0 docs (instrumentation file conventions).',
    'Distilled from the retired pack-nextjs skill void-instrumentation-setup.',
  ],
};

describe('security carries the server pitfalls of the retired packs, without a framework name', () => {
  const rules = between(security, '## Public entry points', '## SQL, authentication and cookies');

  it('places the three sections before SQL and authentication, in agnostic words', () => {
    const headings = [...security.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    const at = headings.indexOf('Public entry points');
    expect(headings.slice(at, at + 4)).toEqual([
      'Public entry points',
      'Configuration',
      'Abuse limits',
      'SQL, authentication and cookies',
    ]);
    expect(rules).not.toMatch(/\b(Next|React|Zod|Upstash|Expo|Express|Hono|tRPC|Vercel|Remix|Nuxt|SvelteKit)\b/);
  });

  it('states exactly the reviewed rules', () => {
    expect(sectionsOf(rules)).toEqual(Object.entries(SERVER_RULES));
  });

  it('limits the whole-form conversion example to single-value forms', () => {
    expect(security).toContain(
      '// Every field of this form has one value; read repeated fields with formData.getAll.\n' +
        'const parsed = CheckoutInputSchema.safeParse(Object.fromEntries(formData));',
    );
  });

  it('wires instrumentation inside the reviewed error rules', () => {
    expect(sectionsOf(between(observability, '## Errors', '## Never log'))).toEqual(Object.entries(ERRORS));
  });

  it('ships exactly the reviewed framework facts', () => {
    expect(sectionsOf(read('void-security/references/stack-examples.md'))).toEqual(Object.entries(SECURITY_STACK));
    expect(sectionsOf(read('void-observability/references/stack-examples.md'))).toEqual(Object.entries(OBSERVABILITY_STACK));
  });
});
