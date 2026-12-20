import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-security/SKILL.md', import.meta.url), 'utf8');
const section = raw.slice(raw.indexOf('## Authorization classes'), raw.indexOf('## LLM and other untrusted sinks'));
const prose = section.replace(/^#+ .*$/gm, '').replace(/^\s*- /gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const sentences = new Set(prose.split(/(?<=[.:;])\s+/));
const has = (sentence: string): void => expect(sentences).toContain(sentence);

describe('security names the authorization classes a review must cover', () => {
  it('authorizes on the server against the resource, with the actor from the session', () => {
    has('Check authentication, then authorization, on the server for every protected operation, against the resource itself rather than the route or the page that links to it.');
    has('Take the actor and tenant from the session, never from the body, path or a hidden field.');
  });

  it('covers object references and every access path', () => {
    has('Load every read, update, delete and export scoped to the actor or tenant, so a guessed id finds nothing.');
    has('Detail, list, search, count, export, download, bulk, webhook and job paths apply the same rule;');
  });

  it('removes access when a role changes and limits fields and functions', () => {
    has('Read role and membership at request time, or revoke sessions and tokens when they change, so a downgraded or removed user loses access at once.');
    has('An update writes only allowlisted fields, so it never sets owner, role, tenant or price.');
    has('An admin action checks the role on the server even when the interface hides it.');
  });

  it('hides existence and proves each class with a refusal test', () => {
    has('Refuse a resource outside the actor\'s scope with not found, so its existence does not leak.');
    has('Prove each class with a test that tries the access as another user, another tenant and a downgraded role, and expects the refusal.');
  });
});
