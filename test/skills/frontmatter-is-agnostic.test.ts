/**
 * A skill is agnostic. Its frontmatter carries nothing this harness invented.
 *
 * The Agent Skills specification defines six fields, and the official validator
 * refuses everything else:
 *
 *     $ npx skills-ref validate packages/core/src/skills/tdd
 *     Unexpected fields in frontmatter: activation, enforcement, eval_targets,
 *     kind, owner, runtimes. Only allowed-tools, compatibility, description,
 *     license, metadata, name are allowed.
 *
 * Seven fields were ours: `kind`, `owner`, `runtimes`, `enforcement`,
 * `eval_targets`, `activation`, `triggers`. None is read by any runtime — they
 * feed this repository's own graph, and `runtimes` additionally tells the
 * installer which skills go to Codex. A skill exported anywhere else carried
 * them for nothing, and failed validation because of them.
 *
 * They now live in a co-located `harness.yaml`, excluded from what a consumer
 * receives exactly as `.source` already is. So the installed SKILL.md is byte
 * for byte the source, and the source is portable.
 *
 * Two Claude Code-specific fields were dropped rather than moved. `when_to_use`
 * folds into `description`, which the spec already asks to say both what a skill
 * does and when to use it. `disable-model-invocation` came back once Codex gained
 * the same control in `agents/openai.yaml` (adr:d27ece75): a skill the model must
 * never start on its own declares both, and is the only exception to the six fields.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

/** The complete set the specification allows in a SKILL.md. */
const SPEC_FIELDS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);

/** The one client field admitted, for a skill only a person launches (adr:d27ece75). */
const HIDE_FROM_CLAUDE = 'disable-model-invocation';

/** Every core and pack skill directory, as [label, absolute path]. */
function skillDirectories(): [string, string][] {
  const found: [string, string][] = [];
  const core = join(ROOT, 'packages/core/src/skills');
  for (const name of readdirSync(core)) {
    if (existsSync(join(core, name, 'SKILL.md'))) found.push([name, join(core, name)]);
  }
  const packs = join(ROOT, 'packages/packs');
  for (const pack of readdirSync(packs)) {
    const dir = join(packs, pack, 'src', 'skills');
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      if (existsSync(join(dir, name, 'SKILL.md'))) found.push([`${pack}/${name}`, join(dir, name)]);
    }
  }
  return found;
}

const SKILLS = skillDirectories();

function frontmatter(path: string): string {
  const text = readFileSync(join(path, 'SKILL.md'), 'utf8');
  return /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
}

function frontmatterKeys(path: string): string[] {
  const block = frontmatter(path);
  return block
    .split('\n')
    .filter((line) => /^[A-Za-z_][A-Za-z0-9_-]*:/.test(line))
    .map((line) => line.slice(0, line.indexOf(':')));
}

describe('the skill file carries only what the specification defines', () => {
  it('finds the skills to check, so an empty sweep cannot pass silently', () => {
    expect(SKILLS.length).toBeGreaterThan(30);
    expect(SKILLS.some(([label]) => label.includes('/'))).toBe(true);
  });

  it.each(SKILLS)('%s declares no field outside the spec', (_label, path) => {
    const extra = frontmatterKeys(path).filter((key) => !SPEC_FIELDS.has(key) && key !== HIDE_FROM_CLAUDE);
    expect(extra).toEqual([]);
  });

  // adr:d27ece75: a skill only a person launches leaves the model's listing on both
  // runtimes, or on neither. Claude reads the frontmatter field, Codex the sidecar.
  it.each(SKILLS)('%s hides itself from Claude and Codex together, or from neither', (_label, path) => {
    const block = frontmatter(path);
    const claude = new RegExp(`^${HIDE_FROM_CLAUDE}:`, 'm').test(block);
    if (claude) expect(new RegExp(`^${HIDE_FROM_CLAUDE}: true\\s*$`, 'm').test(block)).toBe(true);
    const sidecar = join(path, 'agents', 'openai.yaml');
    const codex = existsSync(sidecar)
      && /^policy:\s*\n(?:[ \t]+.*\n)*?[ \t]+allow_implicit_invocation:\s*false\s*$/m.test(readFileSync(sidecar, 'utf8'));
    expect(codex, `Codex policy in ${path}`).toBe(claude);
  });

  it('keeps the loop and the installer out of the model\'s reach', () => {
    const hidden = SKILLS.filter(([, path]) =>
      new RegExp(`^${HIDE_FROM_CLAUDE}: true`, 'm').test(frontmatter(path)),
    ).map(([label]) => label);
    expect(hidden).toEqual(expect.arrayContaining(['void-autopilot', 'void-setup', 'void-doctor']));
  });


});

describe('what belongs to the harness travels beside the skill', () => {
  it.each(SKILLS)('%s carries a harness.yaml', (_label, path) => {
    expect(existsSync(join(path, 'harness.yaml'))).toBe(true);
  });

  // Read with a regex rather than a YAML parser: `yaml` is a workspace-package
  // dependency and this suite runs at the root. The production reader parses
  // properly; here the point is that the two fields are declared at all.
  it.each(SKILLS)('%s declares its kind and its runtimes there', (_label, path) => {
    const meta = readFileSync(join(path, 'harness.yaml'), 'utf8');
    expect(/^kind:\s*(action|standard)\s*$/m.test(meta), `kind in ${path}`).toBe(true);
    expect(/^runtimes:\s*\[.*\]\s*$/m.test(meta), `runtimes in ${path}`).toBe(true);
  });
});
