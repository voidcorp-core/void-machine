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

  it('keeps every strict-family check on in the tested preset', () => {
    const family = [
      'noImplicitAny', 'strictNullChecks', 'strictFunctionTypes', 'strictBindCallApply',
      'strictPropertyInitialization', 'noImplicitThis', 'alwaysStrict', 'useUnknownInCatchVariables',
      'strictBuiltinIteratorReturn',
    ];
    for (const flag of family) expect(preset.compilerOptions[flag]).not.toBe(false);
  });

  it('keeps effects in the shell and failures as values', () => {
    has('The core takes typed input, returns typed output and performs no I/O.');
    has('an injected port makes an effect replaceable, not pure.');
    has('Return expected failures (validation, business rules, known external failures) as a value:');
    expect(raw).toContain('type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };');
    has('A `Result` does not make code exception-free:');
  });

  it('proves exhaustiveness and limits assertions', () => {
    expect(prose).toContain('Prove exhaustiveness: after the handled cases, assign the rest to `never`.');
    has('A `default` branch alone is no proof, and Biome `useExhaustiveSwitchCases` accepts one.');
    has('Never use a double assertion to hide an incompatibility.');
  });

  it('keeps a missing property distinct from a present undefined one', () => {
    expect(prose).toContain('Model absence on purpose: an optional property may be missing, while a `T | undefined` property must be present; under `exactOptionalPropertyTypes` they differ');
  });

  it('does not send a consumer to an unpublished package', () => {
    expect(raw).not.toContain('@voidcorp/pack-monorepo');
  });

  it('stays within the 5 KB audit target', () => {
    expect(Buffer.byteLength(raw)).toBeLessThanOrEqual(5120);
  });
});
