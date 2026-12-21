import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const raw = readFileSync(at('../../packages/core/src/skills/void-architecture/SKILL.md'), 'utf8');
/** Whole sentences, so a negation or a dropped clause cannot pass as a substring. */
const prose = raw
  .replace(/^---[\s\S]*?---\n/, '')
  .replace(/^#+ .*$/gm, '')
  .replace(/^\s*- /gm, '')
  .replace(/\s+/g, ' ');
const sentences = new Set(prose.split(/(?<=[.;])\s+/));
const has = (...wanted: string[]): void => {
  for (const sentence of wanted) expect(sentences).toContain(sentence);
};

const depcruise = at('../../node_modules/.bin/depcruise');
const reference = at('../../packages/core/src/skills/void-architecture/references/dependency-cruiser.json');
const cruise = (fixture: 'good' | 'bad'): { status: number | null; violations: string[] } => {
  const run = spawnSync(depcruise, ['--config', reference, '--output-type', 'err', 'src'], {
    cwd: at(`../fixtures/architecture/${fixture}`),
    encoding: 'utf8',
  });
  const violations = [...run.stdout.matchAll(/error ([a-z-]+): (\S+)/g)].map((m) => `${m[1]} ${m[2]}`).sort();
  return { status: run.status, violations };
};

describe('void-architecture keeps the design rules of the three skills it replaced', () => {
  it('keeps its sections', () => {
    expect([...raw.matchAll(/^## (.+)$/gm)].map((m) => m[1])).toEqual([
      'Modules and seams',
      'Placement and direction',
      'Domain model',
      'Public contracts',
      'Banned by default',
      'Enforcement',
      'Boundaries',
    ]);
  });

  it('designs deep modules behind real seams', () => {
    has(
      'Prefer deep modules: much behaviour behind a small interface.',
      'A seam is real when two adapters fill it;',
      'One adapter is indirection.',
      'A dependency with a local stand-in, such as an in-process database or an in-memory file system, needs no port: test with the stand-in.',
      'The interface is the test surface.',
    );
  });

  it('places code and keeps the dependency direction', () => {
    has(
      'It does no I/O, clock or logging of its own: effects pass through injected ports, so it is not pure.',
      'Keep decisions in pure domain functions it calls.',
      'No business decision and no coordination of several ports.',
      'Validate untrusted input at adapter ingress.',
      'It never imports the domain.',
      'The domain imports nothing outward.',
      'Adapters import ports and infrastructure, and a use-case only when they drive it.',
      'Inject dependencies as a function parameter, composed at the framework boundary.',
    );
  });

  it('keeps the domain model always valid and its contexts apart', () => {
    has(
      "never import another context's types.",
      'An unclear term is an unclear domain: resolve it before naming code.',
      'Keep it small, reference other aggregates by id, and load and save it through its root.',
      'It is always valid: a smart constructor, no public setter, and every change a method that returns a `Result`.',
      'Brand a primitive when it prevents a real mix-up or carries an invariant: ids of different entities, a validated email, money with its currency.',
      'A repository is a port per aggregate with specific methods.',
      'A domain service exists only for an operation across aggregates;',
    );
  });

  it('designs public contracts and their errors before the implementation', () => {
    has(
      'Write the contract before the implementation: operations, input type, output type, error set and guarantees such as idempotency, ordering and pagination.',
      'Export only what a current consumer needs.',
      'Never expose an ORM row, a database model or a framework request.',
      'Return a closed, typed set of failures with stable codes;',
      'consumers match the code, not the message.',
      'Each failure states whether work happened (none, partial or unknown) and whether a retry is safe.',
      "Use the surface's native channel: an HTTP status with an RFC 9457 problem-details body, a typed error class in a library, a non-zero exit in a CLI.",
      'No stack trace, internal id, SQL, secret or personal data crosses the boundary.',
      'Removing, renaming, narrowing an input, adding a required output or changing an error code breaks: ship a new major, or deprecate first (mark it with the replacement, run both for a stated window, remove in the next major).',
      'A new error variant is additive only when consumers already have a default branch.',
      'A network mutation that a client may retry accepts an idempotency key.',
      'A collection that can grow is paginated with a stable cursor from the first version.',
    );
  });

  it('bans the heavy defaults unless a decision brings one back', () => {
    has(
      'DI containers, CQRS, mediator dispatch, event sourcing, a generic `Repository<T>`, anemic models with public setters, and `*Manager`, `*Helper` or `*Util` services.',
      'Bringing one back is a decision recorded with `void-decide`.',
    );
  });

  it('tells a project to start from the reference and states its limit', () => {
    has(
      "For folder rules, start from `references/dependency-cruiser.json`: copy it to the repository root as `.dependency-cruiser.json`, rename its layer paths to the project's folders, and run `depcruise` on the sources in CI.",
      'A rule covers only the paths it names: check that they match the project before claiming enforcement.',
    );
  });
});

describe('the shipped dependency-cruiser reference blocks what the skill bans', () => {
  it('fails every banned direction, type-only imports included', () => {
    const { status, violations } = cruise('bad');
    expect(status).not.toBe(0);
    expect(violations).toEqual([
      'contexts-translate-at-the-boundary src/domain/orders/pricing.ts',
      'domain-depends-on-nothing-outward src/domain/orders/order.ts',
      'infrastructure-does-not-know-the-domain src/infrastructure/db.ts',
      'no-cycles src/domain/billing/invoice.ts',
      'use-cases-reach-the-world-through-ports src/services/checkout.ts',
    ]);
  });

  it('passes a layout that keeps the direction', () => {
    expect(cruise('good')).toEqual({ status: 0, violations: [] });
  });

  it('names in the skill every rule it ships', () => {
    const rules = (JSON.parse(readFileSync(reference, 'utf8')) as { forbidden: { name: string }[] }).forbidden.map(
      (rule) => rule.name,
    );
    expect(rules).toHaveLength(5);
    has(
      'It blocks domain imports of use-cases, adapters or infrastructure, use-case imports of adapters or infrastructure, infrastructure imports of the domain, imports across contexts and cycles, type-only imports included.',
    );
  });
});
