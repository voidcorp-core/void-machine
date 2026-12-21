import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const reference = read('../../packages/core/src/skills/void-frontend-design/references/static-rules.md');
const skill = read('../../packages/core/src/skills/void-frontend-design/SKILL.md');

type Rule = { id: string; tier: string; multiline: boolean; pattern: RegExp; unless: RegExp | undefined };
const rules: Rule[] = [
  ...reference.matchAll(/^- `([a-z-]+)` \((block|ask)(, multi-line)?\): .+? Pattern: `(.+?)`\.(?: Unless: `(.+?)`\.)? Fix: .+$/gm),
].map(([, id = '', tier = '', multiline, source = '', unless]) => ({
  id,
  tier,
  multiline: multiline !== undefined,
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
    expect(flat).toContain('A rule marked multi-line runs alone with `rg -n -U` so it spans lines, as formatters split long values.');
  });

  it('finds formatter-split tells with the multi-line rules', () => {
    const blocks = read('../fixtures/design-static-rules/bad-multiline.txt').split(/\n\s*\n/).filter((block) => block.trim() !== '');
    const tagged = new Set<string>();
    for (const block of blocks) {
      const [tagLine = '', ...body] = block.split('\n');
      const id = /@([a-z-]+)/.exec(tagLine)?.[1] ?? '';
      const rule = rules.find((candidate) => candidate.id === id);
      expect(rule?.multiline, id).toBe(true);
      const text = body.join('\n');
      expect(rule?.pattern.test(text), id).toBe(true);
      expect(body.some((line) => rule?.pattern.test(line)), `${id} must need more than one line`).toBe(false);
      tagged.add(id);
    }
    expect([...tagged].sort()).toEqual(rules.filter((rule) => rule.multiline).map((rule) => rule.id).sort());
  });

  it('never joins two CSS rules or two elements into one multi-line hit', () => {
    const text = read('../fixtures/design-static-rules/good-multiline.txt');
    const found = rules.filter((rule) => rule.multiline && rule.pattern.test(text)).map((rule) => rule.id);
    expect(found).toEqual([]);
  });

  it('keeps line boundaries out of multi-line rules', () => {
    for (const rule of rules.filter((candidate) => candidate.multiline)) expect(rule.pattern.source, rule.id).not.toMatch(/\(\^\||\|\$\)/);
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
