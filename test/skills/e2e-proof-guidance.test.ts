import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').toLowerCase();

const testing = read('packages/core/src/skills/void-tdd/references/test-technique.md');

describe('release E2E guidance', () => {
  it('keeps immutable artifact proof separate from local development feedback', () => {
    expect(testing).toContain('immutable deployable artifact');
    expect(testing).toMatch(/build\s+readiness/);
  });

  it('uses the lowest faithful fixture boundary', () => {
    expect(testing).toContain('lowest faithful boundary');
  });

  it('requires namespaced state and bounded idempotent cleanup', () => {
    expect(testing).toContain('namespaced per run/worker');
    expect(testing).toContain('idempotent');
    expect(testing).toMatch(/cleanup is idempotent and bounded/);
  });

  it('does not turn security controls off to make E2E green', () => {
    expect(testing).toContain('test-only security override');
    expect(testing).toMatch(/production\s+defaults/);
  });

  it('does not recommend retries or assertion-timeout inflation as flake fixes', () => {
    expect(testing).toContain('no retry');
    expect(testing).toMatch(/assertion[-\s]timeout/);
  });
});
