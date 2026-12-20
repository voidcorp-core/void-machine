import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-devex-audit/SKILL.md', import.meta.url), 'utf8');
const section = (heading: string): string => {
  const start = raw.indexOf(`## ${heading}`);
  const next = raw.indexOf('\n## ', start + 1);
  return start === -1 ? '' : raw.slice(start, next === -1 ? undefined : next);
};
const prose = (text: string): string =>
  text.replace(/^#+ .*$/gm, '').replace(/^\s*(?:- |\d+\. )/gm, '').replace(/\s+/g, ' ').trim();
const sentences = (text: string): Set<string> => new Set(prose(text).split(/(?<=[.;])\s+/));
const has = (text: string, ...expected: string[]): void => {
  const set = sentences(text);
  for (const sentence of expected) expect(set).toContain(sentence);
};

describe('devex-audit checks agent-ready errors and docs that stay true to the code', () => {
  it('is found for DX audits', () => {
    const description = /^description: (.+)$/m.exec(raw)?.[1] ?? '';
    for (const trigger of ['DX', 'TTHW', 'API', 'CLI', 'SDK', 'docs', 'error contract']) expect(description).toContain(trigger);
  });

  it('triggers real error paths and treats agents as users', () => {
    has(
      section('Observe the journey'),
      'Errors: trigger relevant bad-input, missing-argument and unauthorized paths on a local or disposable surface, and check each against the agent-ready error contract below.',
      'Agents: a CLI never waits for a terminal it lacks and names a non-interactive alternative such as `--yes`;',
      'it offers structured output such as `--json` and layers `--help`.',
    );
  });

  it('states every contract item, in order', () => {
    const contract = section('Agent-ready error contract');
    has(
      contract,
      'Each triggered error must let it repair the problem or escalate precisely without reading the source: What: the operation that failed and the values that caused it.',
      'Fix: an exact command, flag or edit, or the precise thing a human must provide.',
      'A fix that bypasses a consent or safety boundary does not count.',
      'Recovery: retry, fix first or ask a human;',
      'side effects none, partial, complete or unknown;',
      'a retry bound, then escalate.',
      'An unknown outcome names how to check it (a status command, an idempotency key) before any retry.',
      'Code: a stable code an agent can match, with a documentation anchor.',
      'Context: versions, the config in effect, environment variable names (never values) and the underlying error, not swallowed.',
      'Trace, for unexpected failures only: a local tool prints a compact trace or the path of a file holding it;',
      'a remote service returns a correlation id and keeps internals in its logs.',
      'Redaction: no secret, token, credential-bearing URL or personal data, in traces and nested causes too.',
      'Channel: the surface\'s native failure signal carries these fields, and a failure never reads as success.',
    );
    const order = ['What:', 'Fix:', 'Recovery:', 'Code:', 'Context:', 'Trace,', 'Redaction:', 'Channel:'].map((item) =>
      prose(contract).indexOf(item),
    );
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
  });

  it('accepts each surface\'s native channel', () => {
    const channel = prose(section('Agent-ready error contract'));
    expect(channel).toContain('A CLI exits non-zero (stderr by default, or its documented structured output);');
    expect(channel).toContain('an HTTP API uses its documented error format, such as an error status with an RFC 9457 body or a GraphQL `errors` field;');
    expect(channel).toContain('a library or SDK raises a typed error carrying the code and never exits the host process.');
  });

  it('makes the unsafe outcomes blocking and scopes items by failure class', () => {
    has(
      section('Agent-ready error contract'),
      'A usage error rejected before any work needs what, fix, code, redaction and channel;',
      'A leaked secret, a failure reported as success, an unsafe fix, or a run that hangs or fails for lack of a terminal without naming a non-interactive alternative is always a blocking finding.',
      'A confirmation prompt that guards a destructive action is not one when a flag can supply it.',
    );
  });

  it('requires CI checks that keep docs true to the code', () => {
    has(
      section('Documentation checks'),
      'Docs stay true to the code only when CI checks them and fails the build.',
      'Report each missing check as a finding;',
      'the project picks the tool: Every code example compiles, type-checks or runs against the current source.',
      'Every public export, CLI option and environment variable has a reference entry, and every entry names one that exists.',
      'Every internal link and anchor resolves;',
      'a moved page or renamed anchor keeps a redirect or alias.',
      'Each mode of use has a quick start that ends in working code.',
      'Each fact has one home;',
    );
  });
});
