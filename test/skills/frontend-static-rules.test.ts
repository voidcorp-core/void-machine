import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const reference = read('../../packages/core/src/skills/void-frontend-design/references/static-rules.md');
const skill = read('../../packages/core/src/skills/void-frontend-design/SKILL.md');

type Rule = { id: string; tier: string; pattern: RegExp; unless: RegExp | undefined };
const rules: Rule[] = [
  ...reference.matchAll(/^- `([a-z-]+)` \((block|ask)\): .+? Pattern: `(.+?)`\.(?: Unless: `(.+?)`\.)? Fix: .+$/gm),
].map(([, id = '', tier = '', source = '', unless]) => ({
  id,
  tier,
  pattern: new RegExp(source, 'u'),
  unless: unless === undefined ? undefined : new RegExp(unless, 'u'),
}));
const hits = (rule: Rule, line: string): boolean => rule.pattern.test(line) && !(rule.unless?.test(line) ?? false);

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
    for (const line of tagged) expect(hits(rule, code(line)), line).toBe(true);
  });

  it('flags nothing in clean code', () => {
    const found = good.flatMap((line) => rules.filter((rule) => hits(rule, line)).map((rule) => `${rule.id}: ${line.trim()}`));
    expect(found).toEqual([]);
  });

  it('is run by the review pass before the rest of the technical audit', () => {
    const flat = skill.replace(/\s+/g, ' ');
    const run = flat.indexOf('Run the patterns in `references/static-rules.md` over the changed files');
    const then = flat.indexOf('Then contrast, keyboard path, focus order');
    expect(run).toBeGreaterThan(-1);
    expect(then).toBeGreaterThan(run);
  });

  it('treats a hit as a candidate the reviewer confirms', () => {
    const flat = reference.replace(/\s+/g, ' ');
    expect(flat).toContain('A hit is a candidate: read the line before reporting it.');
    expect(flat).toContain('A confirmed block hit is fixed before merge unless `DESIGN.md` records an override.');
    expect(flat).toContain("`rg -n -g '!*.{test,stories}.*' -e '<pattern>' <files>`");
    expect(flat).toContain('run this one alone with `rg -U` so it spans lines.');
  });

  it('keeps Unless patterns usable on numbered rg output', () => {
    for (const rule of rules) expect(rule.unless?.source ?? '', rule.id).not.toMatch(/^\^|\|\^|\(\^/);
  });

  it('uses only syntax both ripgrep and JavaScript read the same way', () => {
    for (const rule of rules) {
      for (const source of [rule.pattern.source, rule.unless?.source ?? '']) {
        expect(source, rule.id).not.toMatch(/\(\?[=!<]|\\[1-9]|\\b|\\w/);
      }
    }
  });
});
