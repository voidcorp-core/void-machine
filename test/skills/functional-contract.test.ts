import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../packages/core/src/skills/void-functional/SKILL.md', import.meta.url), 'utf8');
const preset = JSON.parse(
  readFileSync(new URL('../../packages/packs/pack-monorepo/src/tsconfig.strict.json', import.meta.url), 'utf8'),
) as { compilerOptions: Record<string, unknown> };
const prose = raw.replace(/^#+ .*$/gm, '').replace(/^\s*- /gm, '').replace(/\s+/g, ' ');
const sentences = new Set(prose.split(/(?<=[.:;])\s+/));
const has = (sentence: string): void => expect(sentences).toContain(sentence);

describe('functional keeps its rules and the tested strict options', () => {
  it('lists exactly the strict options the tested preset enables', () => {
    const section = raw.slice(raw.indexOf('## Compiler and linter'), raw.indexOf('- Reject explicit'));
    const list = section.slice(section.indexOf('script runs:'), section.indexOf('(an older compiler'));
    const named = [...list.matchAll(/`(\w+)`/g)].map((m) => m[1]);
    const flags = [
      'strict', 'noUncheckedIndexedAccess', 'exactOptionalPropertyTypes', 'noPropertyAccessFromIndexSignature',
      'noImplicitOverride', 'noImplicitReturns', 'noFallthroughCasesInSwitch', 'verbatimModuleSyntax', 'erasableSyntaxOnly',
    ];
    expect(new Set(named)).toEqual(new Set(flags));
    for (const flag of flags) expect(preset.compilerOptions[flag]).toBe(true);
  });

  it('keeps effects in the shell and failures as values', () => {
    has('The core takes typed input, returns typed output and performs no I/O.');
    has('an injected port makes an effect replaceable, not pure.');
    has('A `Result` does not make code exception-free:');
  });

  it('proves exhaustiveness and limits assertions', () => {
    expect(prose).toContain('Prove exhaustiveness: after the handled cases, assign the rest to `never`.');
    has('A `default` branch alone is no proof, and Biome `useExhaustiveSwitchCases` accepts one.');
    has('Never use a double assertion to hide an incompatibility.');
  });

  it('does not send a consumer to an unpublished package', () => {
    expect(raw).not.toContain('@voidcorp/pack-monorepo');
  });

  it('stays within the 5 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(5120);
  });
});
