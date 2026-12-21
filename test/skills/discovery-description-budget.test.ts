import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '..', '..');
const ANTI_BLOAT_CHECK = join(ROOT, 'scripts', 'anti-bloat-check.sh');
const BUDGET_CHECK = join(ROOT, 'scripts', 'check-description-budgets.mjs');
const fixtures: string[] = [];

type DescriptionOwner = 'skill' | 'pack' | 'agent' | 'specialist';
type ScalarStyle = 'plain' | 'quoted' | 'folded';

interface Fixture {
  readonly root: string;
  readonly relativePath: string;
}

function write(path: string, content: string): void {
  mkdirSync(resolve(path, '..'), { recursive: true });
  writeFileSync(path, content);
}

function descriptionField(descriptionLength: number, style: ScalarStyle): string {
  const value = 'x'.repeat(descriptionLength);
  if (style === 'quoted') return `description: ${JSON.stringify(value)}`;
  if (style === 'folded') {
    const firstLength = Math.floor((descriptionLength - 1) / 2);
    const secondLength = descriptionLength - firstLength - 1;
    return `description: >-\n  ${'x'.repeat(firstLength)}\n  ${'x'.repeat(secondLength)}`;
  }
  return `description: ${value}`;
}

function createFixture(
  owner: DescriptionOwner,
  descriptionLength: number,
  style: ScalarStyle = 'plain',
): Fixture {
  const root = mkdtempSync(join(tmpdir(), 'void-description-budget-'));
  fixtures.push(root);

  const skillDirectory = join(root, 'packages', 'core', 'src', 'skills', 'void-example');
  const skillDescription = owner === 'skill'
    ? descriptionField(descriptionLength, style)
    : 'description: A short discovery description.';
  write(
    join(skillDirectory, 'SKILL.md'),
    `---\nname: void-example\n${skillDescription}\n---\n\n# Example\n`,
  );
  write(join(skillDirectory, 'harness.yaml'), 'kind: standard\nruntimes: [claude, codex]\n');
  write(join(skillDirectory, '.source'), 'Fixture source.\n');
  write(join(root, 'docs', 'plans', 'skill-audits', 'void-example.md'), '# Fixture audit\n');

  let relativePath = 'packages/core/src/skills/void-example/SKILL.md';
  if (owner === 'pack') {
    relativePath = 'packages/packs/example/src/skills/void-pack-example/SKILL.md';
    const packSkillDirectory = join(root, 'packages', 'packs', 'example', 'src', 'skills', 'void-pack-example');
    write(
      join(packSkillDirectory, 'SKILL.md'),
      `---\nname: void-pack-example\n${descriptionField(descriptionLength, style)}\n---\n\n# Pack example\n`,
    );
    write(join(packSkillDirectory, 'harness.yaml'), 'kind: standard\nruntimes: [claude, codex]\n');
    write(join(packSkillDirectory, '.source'), 'Fixture source.\n');
    write(join(root, 'docs', 'plans', 'skill-audits', 'void-pack-example.md'), '# Pack fixture audit\n');
  }

  if (owner === 'agent') {
    relativePath = 'packages/core/src/agents/example-agent.md';
    write(
      join(root, 'packages', 'core', 'src', 'agents', 'example-agent.md'),
      `---\nname: example-agent\n${descriptionField(descriptionLength, style)}\ntools: Read, Grep, Glob\n---\n\n# Example agent\n`,
    );
  }

  if (owner === 'specialist') {
    relativePath = 'packages/core/src/specialists/example-agent.yaml';
    write(
      join(root, relativePath),
      `name: example-agent\n${descriptionField(descriptionLength, style)}\n`,
    );
  }

  return { root, relativePath };
}

function runGate(owner: DescriptionOwner, descriptionLength: number, style: ScalarStyle = 'plain') {
  const fixture = createFixture(owner, descriptionLength, style);
  const result = spawnSync('bash', [ANTI_BLOAT_CHECK], {
    cwd: fixture.root,
    encoding: 'utf8',
  });
  return { ...fixture, result };
}

function runFixture(fixture: Fixture) {
  return spawnSync('bash', [ANTI_BLOAT_CHECK], {
    cwd: fixture.root,
    encoding: 'utf8',
  });
}

afterEach(() => {
  for (const fixture of fixtures.splice(0)) rmSync(fixture, { recursive: true, force: true });
});

describe('discovery description budget', () => {
  describe.each<DescriptionOwner>(['skill', 'pack', 'agent', 'specialist'])('%s boundary', (owner) => {
    it('accepts 250 characters without a note', () => {
      const { result } = runGate(owner, 250);
      expect(result.status).toBe(0);
      expect(`${result.stdout}${result.stderr}`).not.toContain('NOTE:');
    });

    it.each([251, 500])('rejects %i characters', (length) => {
      const { relativePath, result } = runGate(owner, length);
      expect(result.status).toBe(1);
      expect(`${result.stdout}${result.stderr}`).toContain(
        `FAIL: ${relativePath} description is ${length} chars (cap 250)`,
      );
    });
  });

  it('rejects an agent without a tools allowlist', () => {
    const fixture = createFixture('agent', 10);
    write(
      join(fixture.root, fixture.relativePath),
      `---\nname: example-agent\ndescription: short\n---\n\n# Example agent\n`,
    );
    const result = runFixture(fixture);
    const output = `${result.stdout}${result.stderr}`;

    expect(result.status).toBe(1);
    expect(output).toContain(
      `FAIL: ${fixture.relativePath} must declare a non-empty frontmatter 'tools:' allowlist`,
    );
  });

  it('rejects an agent with an empty tools allowlist', () => {
    const fixture = createFixture('agent', 10);
    write(
      join(fixture.root, fixture.relativePath),
      `---\nname: example-agent\ndescription: short\ntools:   \n---\n\n# Example agent\n`,
    );
    const result = runFixture(fixture);
    const output = `${result.stdout}${result.stderr}`;

    expect(result.status).toBe(1);
    expect(output).toContain(
      `FAIL: ${fixture.relativePath} must declare a non-empty frontmatter 'tools:' allowlist`,
    );
  });

  describe.each<ScalarStyle>(['folded', 'quoted'])('%s YAML scalar', (style) => {
    it.each([250, 251])('measures the resolved %i-character value', (length) => {
      const { relativePath, result } = runGate('skill', length, style);
      expect(result.status).toBe(length === 250 ? 0 : 1);
      if (length === 251) {
        expect(`${result.stdout}${result.stderr}`).toContain(
          `FAIL: ${relativePath} description is 251 chars (cap 250)`,
        );
      }
    });
  });

  it.each([
    ['malformed YAML', 'description: ['],
    ['a missing description', 'license: MIT'],
    ['a non-string description', 'description: [one, two]'],
  ])('fails closed when %s cannot be measured', (_label, field) => {
    const fixture = createFixture('skill', 10);
    write(
      join(fixture.root, fixture.relativePath),
      `---\nname: void-example\n${field}\n---\n\n# Example\n`,
    );
    const result = runFixture(fixture);
    const output = `${result.stdout}${result.stderr}`;

    expect(result.status).toBe(1);
    expect(output).toContain(`FAIL: ${fixture.relativePath} description cannot be measured`);
  });
});

describe('skill listing budget', () => {
  /** Writes one skill and returns its SKILL.md path. */
  function skill(root: string, name: string, descriptionLength: number, hidden = false): string {
    const path = join(root, 'skills', name, 'SKILL.md');
    const hide = hidden ? 'disable-model-invocation: true\n' : '';
    write(path, `---\nname: ${name}\ndescription: ${'x'.repeat(descriptionLength)}\n${hide}---\n\n# ${name}\n`);
    return path;
  }

  function runBudget(paths: string[], listingCap: number) {
    return spawnSync('node', [BUDGET_CHECK, '250', '250', String(listingCap)], {
      input: `${paths.join('\n')}\n`,
      encoding: 'utf8',
    });
  }

  function root(): string {
    const dir = mkdtempSync(join(tmpdir(), 'void-listing-budget-'));
    fixtures.push(dir);
    return dir;
  }

  it('counts the name and the description of every skill the model sees', () => {
    const dir = root();
    const paths = [skill(dir, 'void-one', 200), skill(dir, 'void-two', 200)];
    // void-one + 200, void-two + 200: 8 + 200 + 8 + 200 = 416.
    const over = runBudget(paths, 415);
    expect(over.status).toBe(1);
    expect(`${over.stdout}${over.stderr}`).toContain('FAIL: skill listing is 416 chars (cap 415)');
    const within = runBudget(paths, 416);
    expect(within.status).toBe(0);
    expect(within.stdout).toContain('skill listing: 416 of 416 chars');
  });

  it('leaves out a skill only a person launches', () => {
    const dir = root();
    const paths = [skill(dir, 'void-one', 200), skill(dir, 'void-two', 200, true)];
    const result = runBudget(paths, 208);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('skill listing: 208 of 208 chars');
  });

  it('does not count agents, which are listed elsewhere', () => {
    const dir = root();
    const agent = join(dir, 'agents', 'example-agent.md');
    write(agent, `---\nname: example-agent\ndescription: ${'x'.repeat(200)}\ntools: Read\n---\n`);
    const result = runBudget([skill(dir, 'void-one', 10), agent], 18);
    expect(result.status).toBe(0);
  });
});
