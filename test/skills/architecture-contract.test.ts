import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const raw = readFileSync(at('../../packages/core/src/skills/void-architecture/SKILL.md'), 'utf8');

/**
 * Every sentence of each rule section, in order, under its heading. A rule cannot be dropped,
 * negated, weakened or moved under another heading without changing this map in the same commit.
 */
const RULES: Record<string, string[]> = {
  'Modules and seams': [
    'A module is anything with an interface and an implementation.',
    'Its interface is everything a caller must know: types, invariants, ordering, error modes, configuration and performance.',
    'Prefer deep modules: much behaviour behind a small interface.',
    'Deletion test: if deleting a module spreads its complexity across callers, it earns its place;',
    'if the complexity vanishes, it was a pass-through.',
    'A seam is real when two adapters fill it;',
    'a production and a test adapter count.',
    'One adapter is indirection.',
    'A dependency with a local stand-in, such as an in-process database or an in-memory file system, needs no port: test with the stand-in.',
    'The interface is the test surface.',
    'A test that must reach past it means the module has the wrong shape.',
    'A package earns its boundary through one coherent responsibility and a public contract its consumers need.',
    'A grab-bag package of utilities, hooks or types has no responsibility: return each part to the owner that uses it.',
    "Weigh the boundary's cost (coordinated changes, builds, release compatibility) against keeping the code local;",
    'neither a consumer count nor elapsed time decides extraction.',
    'Exports expose source or compiled files as the consumers can load them;',
    'verify them from the real consumers through the path they load.',
    'Fold a package back when that removes real coordination cost without losing an independent contract.',
  ],
  'Placement and direction': [
    'Domain: entities, value objects, rules and the port interfaces it owns.',
    'No I/O.',
    'Use-case: one function per user goal.',
    'It takes `deps` (ports) and validated input and returns a `Result`.',
    'It does no I/O, clock or logging of its own: effects pass through injected ports, so it is not pure.',
    'Keep decisions in pure domain functions it calls.',
    'Adapter: translates between a port and one technology.',
    'No business decision and no coordination of several ports.',
    'Validate untrusted input at adapter ingress.',
    'Infrastructure: client instances and their configuration.',
    'It never imports the domain.',
    'The domain imports nothing outward.',
    'Use-cases import the domain.',
    'Adapters import ports and infrastructure, and a use-case only when they drive it.',
    'Inject dependencies as a function parameter, composed at the framework boundary.',
    'Wrap a cross-cutting concern, such as a transaction or a trace, around the use-case at the call site.',
    'Split a use-case with more than five dependencies or a feature-flag branch.',
    'Split a port that serves several capabilities.',
  ],
  'Domain model': [
    'A bounded context is one language in one module or package.',
    'Inside it, a term has one meaning.',
    'Another context keeps its own type and an adapter translates at the boundary;',
    "never import another context's types.",
    "Use the stakeholders' words and check new terms against the project glossary.",
    'An unclear term is an unclear domain: resolve it before naming code.',
    'An aggregate is a consistency boundary.',
    'Keep it small, reference other aggregates by id, and load and save it through its root.',
    'It is always valid: a smart constructor, no public setter, and every change a method that returns a `Result`.',
    'Model a workflow whose data differs per state as a discriminated union with typed transitions.',
    'Use a class for an aggregate with many invariants and behaviour.',
    'A value object is immutable and equal by its attributes.',
    'Brand a primitive when it prevents a real mix-up or carries an invariant: ids of different entities, a validated email, money with its currency.',
    'A repository is a port per aggregate with specific methods.',
    'Offer no delete for an aggregate that is never deleted.',
    'A domain service exists only for an operation across aggregates;',
    'single-aggregate behaviour is a method.',
    'Aggregates collect typed domain events.',
    'The use-case records them in the same transaction as the change, and they are published afterwards (`void-async-safety` owns the outbox).',
  ],
  'Public contracts': [
    'Write the contract before the implementation: operations, input type, output type, error set and guarantees such as idempotency, ordering and pagination.',
    'Review it on its own.',
    'Export only what a current consumer needs.',
    'Adding later is safe;',
    'removing breaks.',
    'Make misuse fail to compile: a named options object, a union instead of a boolean, a validated value object instead of a raw primitive.',
    'Boundary types are dedicated.',
    'Never expose an ORM row, a database model or a framework request.',
    'Parse external input with a schema at the boundary.',
    'Errors are part of the contract.',
    'Return a closed, typed set of failures with stable codes;',
    'consumers match the code, not the message.',
    'Each failure states whether work happened (none, partial, complete or unknown) and whether a retry is safe.',
    "Use the surface's documented error format: an error status with an RFC 9457 body or a GraphQL `errors` field for HTTP, a typed error class in a library, a non-zero exit in a CLI.",
    "Keep each code's HTTP status stable.",
    'No stack trace, internal id, SQL, secret or personal data crosses the boundary.',
    '`void-devex-audit` audits the full agent-ready error contract.',
    'An additive change is minor.',
    'Removing, renaming, narrowing an input, adding a required output or changing an error code or its status breaks: ship a new major, or deprecate first (mark it with the replacement, run both for a stated window, remove in the next major).',
    'A new error variant is additive only when consumers already have a default branch.',
    'A network mutation that a client may retry accepts an idempotency key, and the server applies one effect per key.',
    'A collection that can grow is paginated with a stable cursor from the first version.',
  ],
  'Banned by default': [
    'DI containers, CQRS, mediator dispatch, event sourcing, a generic `Repository<T>`, anemic models with public setters, and `*Manager`, `*Helper` or `*Util` services.',
    'Bringing one back is a decision recorded with `void-decide`.',
  ],
  'Enforcement': [
    'Review checks direction and contracts.',
    "For folder rules, start from `references/dependency-cruiser.json`: copy it to the repository root as `.dependency-cruiser.json`, rename its layer paths to the project's folders, point `tsConfig` at the project's tsconfig so path aliases resolve, and run `depcruise` on the sources in CI.",
    'It blocks domain imports of use-cases, adapters or infrastructure;',
    'use-case imports of adapters or infrastructure;',
    'infrastructure imports of the domain, use-cases or adapters;',
    'imports between contexts inside the domain, except a `shared` kernel;',
    'cycles;',
    'and imports it cannot resolve.',
    'Type imports and aliased imports count.',
    'Context folders use lowercase letters, digits and hyphens;',
    'the reference refuses any other name.',
    'A rule covers only the paths it names: check that they match the project before claiming enforcement.',
    'This repository runs the reference against fixtures in its own CI.',
  ],
};

const ruleSections = (): Record<string, string[]> =>
  Object.fromEntries(
    raw
      .split(/^## /m)
      .slice(1)
      .map((part) => {
        const [heading = '', ...body] = part.split('\n');
        return [heading, body.join('\n').replace(/^\s*- /gm, '').replace(/\s+/g, ' ').trim().split(/(?<=[.;])\s+/)] as const;
      })
      .filter(([heading]) => heading !== 'Boundaries'),
  );

const depcruise = at('../../node_modules/.bin/depcruise');
const reference = at('../../packages/core/src/skills/void-architecture/references/dependency-cruiser.json');
const cruise = (fixture: 'good' | 'bad'): { status: number | null; violations: string[] } => {
  const run = spawnSync(depcruise, ['--config', reference, '--output-type', 'err', 'src'], {
    cwd: at(`../fixtures/architecture/${fixture}`),
    encoding: 'utf8',
  });
  const violations = [...run.stdout.matchAll(/error ([a-z-]+): (\S+) →\s+(\S+)/g)]
    .map((m) => `${m[1]} ${m[2]} -> ${m[3]}`)
    .sort();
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

  it('states exactly the reviewed rules', () => {
    expect(ruleSections()).toEqual(RULES);
  });
});

describe('the shipped dependency-cruiser reference blocks what the skill bans', () => {
  it('fails every banned direction, through relative, aliased and type-only imports', () => {
    const { status, violations } = cruise('bad');
    expect(status).not.toBe(0);
    expect(violations).toEqual([
      'context-folders-use-plain-names src/domain/orders_v2/legacy.ts -> src/domain/billing/invoice.ts',
      'contexts-translate-at-the-boundary src/domain/orders/pricing.ts -> src/domain/billing/invoice.ts',
      'domain-depends-on-nothing-outward src/domain/orders/order.ts -> src/adapters/orders.ts',
      'domain-depends-on-nothing-outward src/domain/orders/totals.ts -> src/infrastructure/client.ts',
      'domain-depends-on-nothing-outward src/domain/orders/totals.ts -> src/services/checkout.ts',
      'infrastructure-stays-below-the-adapters src/infrastructure/db.ts -> src/domain/orders/order.ts',
      'infrastructure-stays-below-the-adapters src/infrastructure/pool.ts -> src/adapters/orders.ts',
      'infrastructure-stays-below-the-adapters src/infrastructure/wiring.ts -> src/services/report.ts',
      'no-cycles src/domain/billing/invoice.ts -> src/domain/billing/ledger.ts',
      'resolve-every-import src/domain/orders/ghost.ts -> ./missing',
      'use-cases-reach-the-world-through-ports src/services/checkout.ts -> src/adapters/orders.ts',
      'use-cases-reach-the-world-through-ports src/services/report.ts -> src/infrastructure/client.ts',
    ]);
  });

  it('passes a layout that keeps the direction, with aliases and a shared kernel', () => {
    expect(cruise('good')).toEqual({ status: 0, violations: [] });
  });

  it('keeps the passing fixture a project that compiles', () => {
    const run = spawnSync(at('../../node_modules/.bin/tsc'), ['-p', at('../fixtures/architecture/good')], { encoding: 'utf8' });
    expect(run.stdout + run.stderr).toBe('');
    expect(run.status).toBe(0);
  });

  it('captures context names that cannot carry regular-expression syntax', () => {
    const config = JSON.parse(readFileSync(reference, 'utf8')) as {
      forbidden: { name: string; from: { path?: string } }[];
    };
    const contexts = config.forbidden.find((rule) => rule.name === 'contexts-translate-at-the-boundary');
    expect(contexts?.from.path).toBe('^src/domain/([a-z0-9-]+)/');
  });
});
