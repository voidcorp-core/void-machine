import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const squawk = at('../../node_modules/.bin/squawk');
const config = at('../../packages/core/src/skills/void-migrations/references/squawk.toml');

const lint = (fixture: string): { status: number | null; rules: Set<string> } => {
  const run = spawnSync(squawk, ['--config', config, '--reporter', 'gcc', at(`../fixtures/squawk/${fixture}`)], {
    encoding: 'utf8',
  });
  const rules = new Set([...run.stdout.matchAll(/: (?:warning|error): ([a-z-]+) /g)].map((m) => m[1] ?? ''));
  return { status: run.status, rules };
};

describe('the shipped Squawk reference blocks the DDL void-migrations bans', () => {
  it('fails a migration with a blocking index, a rename, a required column, a type change and no timeouts', () => {
    const { status, rules } = lint('unsafe.sql');
    expect(status).toBe(1);
    for (const rule of [
      'require-concurrent-index-creation',
      'renaming-column',
      'adding-required-field',
      'changing-column-type',
      'require-lock-timeout',
      'require-statement-timeout',
    ]) {
      expect(rules).toContain(rule);
    }
  });

  it('fails a concurrent index inside the transaction the migrator opens', () => {
    const { status, rules } = lint('concurrent-in-transaction.sql');
    expect(status).toBe(1);
    expect(rules).toContain('ban-concurrent-index-creation-in-transaction');
  });

  it('passes a migration that sets its timeouts and adds a nullable column', () => {
    expect(lint('safe.sql')).toEqual({ status: 0, rules: new Set() });
  });

  it('passes migration D only through the reasoned ignore the skill prescribes', () => {
    expect(lint('set-not-null-after-check.sql')).toEqual({ status: 0, rules: new Set() });
  });

  it('misses a concurrent index alone in its file, the gap the skill states', () => {
    expect(lint('lone-concurrent-index.sql')).toEqual({ status: 0, rules: new Set() });
    const skill = readFileSync(at('../../packages/core/src/skills/void-migrations/SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    expect(skill).toContain('report a concurrent index that is alone in its file,');
  });

  it('is the reference the skill tells a project to start from', () => {
    const skill = readFileSync(at('../../packages/core/src/skills/void-migrations/SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    expect(skill).toContain('Start from `references/squawk.toml`: copy it to the repository root as `.squawk.toml`');
    expect(skill).toContain('Keep every default rule;');
  });
});
