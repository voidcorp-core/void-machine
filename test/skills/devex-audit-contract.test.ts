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
const sentences = (text: string): Set<string> => new Set(prose(text).split(/(?<=[.:;])\s+/));

describe('devex-audit checks agent-ready errors and docs that stay true to the code', () => {
  it('names every item of the agent-ready error contract, in order', () => {
    const contract = prose(section('Agent-ready error contract'));
    const items = [
      'What failed, in the user\'s terms.',
      'The fix, or the safe next command.',
      'Recovery: what already happened, and whether a retry is safe.',
      'A stable code an agent can match.',
      'Context: the input, file or resource concerned.',
      'A trace or log reference when the failure is on the server.',
      'Redaction: no secret, token or personal data.',
      'Channel: a CLI exits non-zero and writes to stderr;',
    ];
    const at = items.map((item) => contract.indexOf(item));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
  });

  it('makes the unsafe error outcomes blocking', () => {
    const s = sentences(section('Agent-ready error contract'));
    expect(s).toContain('A failure never reports success, and no prompt blocks a run without a terminal.');
    expect(s).toContain(
      'A leaked secret, a failure reported as success, an unsafe fix or a blocking prompt is always a blocking finding.',
    );
    expect(s).toContain('an HTTP API returns an error status with an RFC 9457 problem body.');
  });

  it('requires CI checks that keep docs true to the code', () => {
    const s = sentences(section('Documentation checks'));
    expect(s).toContain('Every code example compiles or type-checks against the current source.');
    expect(s).toContain('Every public export has a reference entry, and every entry names a public export.');
    expect(s).toContain('Every internal link and anchor resolves;');
    expect(s).toContain('a moved page keeps a redirect.');
    expect(s).toContain('Report each missing check as a finding;');
  });

  it('treats agents as users of the surface', () => {
    expect(prose(section('Observe the journey'))).toContain(
      'Agents: the tool runs non-interactively by default, offers structured output such as `--json`, and layers `--help` from summary to detail.',
    );
  });
});
