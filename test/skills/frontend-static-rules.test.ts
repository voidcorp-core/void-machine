import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const reference = read('../../packages/core/src/skills/void-frontend-design/references/static-rules.md');
const skill = read('../../packages/core/src/skills/void-frontend-design/SKILL.md');

type Rule = { id: string; tier: string; pattern: RegExp };
const rules: Rule[] = [...reference.matchAll(/^- `([a-z-]+)` \((block|ask)\): .+? Pattern: `(.+?)`\. Fix: .+$/gm)].map(
  ([, id = '', tier = '', source = '']) => ({ id, tier, pattern: new RegExp(source, 'u') }),
);

const lines = (path: string): string[] => read(path).split('\n').filter((line) => line.trim() !== '');
const bad = [...lines('../fixtures/design-static-rules/bad.tsx.txt'), ...lines('../fixtures/design-static-rules/bad.css.txt')];
const good = [...lines('../fixtures/design-static-rules/good.tsx.txt'), ...lines('../fixtures/design-static-rules/good.css.txt')];
const code = (line: string): string => line.replace(/\s*(\/\/|\/\*) @.*$/, '');

describe('frontend-design static rules find real tells and spare clean code', () => {
  it('parses every listed rule', () => {
    expect(rules.length).toBe(reference.split('\n').filter((line) => line.startsWith('- `')).length);
    expect(rules.length).toBeGreaterThanOrEqual(20);
    expect(new Set(rules.map((rule) => rule.id)).size).toBe(rules.length);
  });

  it('keeps a rule for every tell the fixtures name', () => {
    const tags = new Set(bad.flatMap((line) => [...line.matchAll(/@([a-z-]+)/g)].map(([, tag = '']) => tag)));
    expect([...tags].sort()).toEqual(rules.map((rule) => rule.id).sort());
  });

  it.each(rules)('$id finds the line tagged with it', (rule) => {
    const tagged = bad.filter((line) => new RegExp(`@${rule.id}\\b`).test(line));
    expect(tagged.length).toBeGreaterThan(0);
    for (const line of tagged) expect(rule.pattern.test(code(line)), line).toBe(true);
  });

  it('flags nothing in clean code', () => {
    const hits = good.flatMap((line) => rules.filter((rule) => rule.pattern.test(line)).map((rule) => `${rule.id}: ${line.trim()}`));
    expect(hits).toEqual([]);
  });

  it('is run by the review pass', () => {
    expect(skill).toContain('`references/static-rules.md`');
  });
});
