import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const body = readFileSync(new URL('../../packages/core/src/skills/void-tdd/SKILL.md', import.meta.url), 'utf8')
  .replace(/\s+/g, ' ');

// These rules decide whether a proof can authorize delivery. They live in the body, never only in
// a reference, because implement and autopilot read a green result as permission.
describe('void-tdd keeps evidence honest in its body', () => {
  it.each([
    'the real runner output, not a checklist',
    'a later change invalidates the affected proof',
    'A coverage declaration or a sibling test file is not RED evidence',
    'Missing evidence is unknown, never reconstructed from memory',
    'A safety-critical gap still blocks',
    'Verify important integration contracts against the real system',
    'never lower them to get green',
    'No retry, quarantine, skip or assertion-timeout inflation is a flake fix',
  ])('states: %s', (rule) => {
    expect(body).toContain(rule);
  });
});
