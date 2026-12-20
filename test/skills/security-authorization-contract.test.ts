import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-security/SKILL.md', import.meta.url), 'utf8');
const section = raw.slice(raw.indexOf('## Authorization classes'), raw.indexOf('## LLM and other untrusted sinks'));
const prose = section.replace(/^#+ .*$/gm, '').replace(/^\s*- /gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const sentences = new Set(prose.split(/(?<=[.:;])\s+/));
const has = (sentence: string): void => expect(sentences).toContain(sentence);

describe('security names the authorization classes a review must cover', () => {
  it('authorizes on the server against the resource, with a verified actor', () => {
    has('Check authentication, then authorization, on the server for every protected operation, against the resource itself rather than the route or the page that links to it.');
    has('Take the actor from the session.');
    has("Accept a tenant named in the path or body only after the server checks the actor's membership;");
    has('never trust a hidden field.');
    has('A webhook or job has no session:');
    has("its actor is the verified signature or the job's recorded principal (`void-async-safety`).");
  });

  it('covers object references and every access path', () => {
    has('Object reference (IDOR).');
    has('Load every read, update, delete and export scoped to the actor or tenant, so a guessed id finds nothing.');
    has('A valid id format is not authorization.');
    has('Detail, list, search, count, export, download, bulk, webhook and job paths apply the same rule.');
    has('A list that filters while the download does not still leaks.');
    has('A signed URL is short-lived and names one object.');
  });

  it('removes access when a role changes, including stateless tokens', () => {
    has('Read role and membership at request time, or revoke sessions and tokens when they change, so a downgraded or removed user loses access at once.');
    has('A role claim in a stateless token stays valid until it expires;');
    has('when it cannot be revoked, read the role on the server.');
  });

  it('limits writes and reads by property, and functions by role', () => {
    has('A generic update from client input writes only allowlisted fields, never owner, role, tenant or price.');
    has('A dedicated operation changes a role or an owner and checks its own permission.');
    has('A response returns only the fields the actor may read, not the whole record.');
    has('An admin action checks the role on the server even when the interface hides it.');
  });

  it('hides existence and proves each class with a refusal test', () => {
    has('Refuse a resource the actor cannot see with not found, so its existence does not leak;');
    has('a visible resource refused for a missing permission may answer forbidden.');
    has('Prove each class with a test that tries the access as another user, another tenant and a downgraded role, and expects the refusal.');
  });
});
