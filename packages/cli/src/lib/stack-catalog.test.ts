import { mkdtemp, mkdir, writeFile, rm, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildStackCatalog } from './stack-catalog.js';
import { validateHarnessManifest } from './harness-manifest.js';

const roots: string[] = [];
const definition = {
  name: 'harness-example', label: 'Example', description: 'Example stack',
  signals: { rootFiles: ['example.json'], workspaceFiles: [], dependencies: ['^example$'] },
};

async function skill(
  root: string, owner: string, name: string, runtimes = ['codex'],
): Promise<void> {
  const dir = join(root, owner, 'src/skills', name);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'SKILL.md'), `---\nname: ${name}\ndescription: Example\n---\n`);
  await writeFile(join(dir, 'harness.yaml'), [
    'kind: standard', 'owner: voidcorp', `runtimes: ${JSON.stringify(runtimes)}`,
    'enforcement: { floor: ci }', 'eval_targets: []', '',
  ].join('\n'));
}

async function fixture(packs: object[] = [definition]): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'stack-catalog-source-'));
  roots.push(root);
  await mkdir(join(root, 'core/src/data'), { recursive: true });
  await mkdir(join(root, 'core/src/.claude-plugin'), { recursive: true });
  await writeFile(join(root, 'core/src/data/packs.json'), JSON.stringify(packs));
  await writeFile(join(root, 'core/src/.claude-plugin/plugin.json'), JSON.stringify({
    name: 'harness', description: 'Core guidance',
  }));
  await skill(root, 'core', 'void-core', ['claude', 'codex']);
  await skill(root, 'packs/pack-example', 'void-example');
  return root;
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe('portable stack catalogue', () => {
  it('derives each source skill under its directory owner with its manifest runtimes', async () => {
    const root = resolve('packages');
    const catalog = await buildStackCatalog(root);
    for (const owner of [catalog.core, ...catalog.packs]) {
      const directory = owner.name === 'harness'
        ? 'core' : `packs/${owner.name.replace('harness-', 'pack-')}`;
      const source = join(root, directory, 'src/skills');
      const names = (await readdir(source, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
      expect(owner.skills.map((entry) => entry.name)).toEqual(names);
      for (const entry of owner.skills) {
        const manifest = await readFile(join(source, entry.name, 'harness.yaml'), 'utf8');
        const verdict = validateHarnessManifest(manifest);
        expect(verdict.ok && verdict.manifest.runtimes).toEqual(entry.runtimes);
      }
    }
  });

  it('reflects additions and removals without a second list of skills', async () => {
    const root = await fixture();
    const initial = await buildStackCatalog(root);
    expect(initial.packs[0]).toEqual({
      ...definition, skills: [{ name: 'void-example', runtimes: ['codex'] }],
    });
    expect(initial.core.skills).toEqual([{ name: 'void-core', runtimes: ['claude', 'codex'] }]);
    await skill(root, 'packs/pack-example', 'void-added', ['claude']);
    const added = await buildStackCatalog(root);
    expect(added.packs[0]?.skills.map((entry) => entry.name))
      .toEqual(['void-added', 'void-example']);
    await rm(join(root, 'packs/pack-example/src/skills/void-example'), { recursive: true });
    expect((await buildStackCatalog(root)).packs[0]?.skills).toEqual([
      { name: 'void-added', runtimes: ['claude'] },
    ]);
  });

  it('refuses a skill identity owned by core and a pack', async () => {
    const root = await fixture();
    await skill(root, 'packs/pack-example', 'void-core');
    await expect(buildStackCatalog(root)).rejects.toThrow(/Duplicate skill.*void-core/);
  });

  it('refuses an invalid runtime manifest instead of publishing an incomplete view', async () => {
    const root = await fixture();
    await skill(root, 'packs/pack-example', 'void-example', ['unavailable-runtime']);
    await expect(buildStackCatalog(root)).rejects.toThrow(/void-example.*runtimes/);
  });

  it('refuses duplicate pack identities', async () => {
    await expect(buildStackCatalog(await fixture([definition, definition])))
      .rejects.toThrow(/Duplicate pack.*harness-example/);
  });

  it('refuses malformed detection expressions', async () => {
    const broken = { ...definition, signals: { ...definition.signals, dependencies: ['['] } };
    await expect(buildStackCatalog(await fixture([broken]))).rejects.toThrow(/regular expression/);
  });

  it('refuses an undeclared pack directory instead of silently omitting its skills', async () => {
    const root = await fixture();
    await skill(root, 'packs/pack-other', 'void-other');
    await expect(buildStackCatalog(root)).rejects.toThrow(/Undeclared pack.*pack-other/);
  });
});
