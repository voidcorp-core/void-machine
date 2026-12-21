// Build-time view of portable descriptors and the existing skill ownership tree.
import { readFile, readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import * as z from 'zod';
import { validateHarnessManifest, type HarnessManifest } from './harness-manifest.js';
import { parsePackDefinitions, type PackDefinition } from './pack-definitions.js';

interface CatalogSkill {
  readonly name: string;
  readonly runtimes: HarnessManifest['runtimes'];
}

export interface StackCatalog {
  readonly schemaVersion: 1;
  readonly core: {
    readonly name: string;
    readonly description: string;
    readonly skills: CatalogSkill[];
  };
  readonly packs: (PackDefinition & { readonly skills: CatalogSkill[] })[];
}

const coreIdentity = z.object({ name: z.literal('harness'), description: z.string().min(1) });

/** Reads source assets only; callers own serialization and publication. */
export async function buildStackCatalog(packagesRoot: string): Promise<StackCatalog> {
  const coreSource = join(packagesRoot, 'core/src');
  const definitions = parsePackDefinitions(JSON.parse(
    await readFile(join(coreSource, 'data/packs.json'), 'utf8'),
  ));
  const declared = new Set(definitions.map((pack) => pack.name.replace(/^harness-/, 'pack-')));
  for (const entry of await readdir(join(packagesRoot, 'packs'), { withFileTypes: true })) {
    if (entry.isDirectory() && !declared.has(entry.name)) {
      throw new Error(`Undeclared pack directory: ${entry.name}`);
    }
  }
  const identity = coreIdentity.parse(JSON.parse(
    await readFile(join(coreSource, '.claude-plugin/plugin.json'), 'utf8'),
  ));
  const owners = new Map<string, string>();
  const core = { ...identity, skills: await readSkills(coreSource, identity.name, owners) };
  const packs: StackCatalog['packs'] = [];
  for (const pack of definitions) {
    const source = join(packagesRoot, 'packs', pack.name.replace(/^harness-/, 'pack-'), 'src');
    packs.push({ ...pack, skills: await readSkills(source, pack.name, owners) });
  }
  return { schemaVersion: 1, core, packs };
}

async function readSkills(
  source: string, owner: string, owners: Map<string, string>,
): Promise<CatalogSkill[]> {
  const root = join(source, 'skills');
  const names = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  const skills: CatalogSkill[] = [];
  for (const name of names) {
    const previous = owners.get(name);
    if (previous !== undefined) {
      throw new Error(`Duplicate skill identity: ${name} (${previous}, ${owner})`);
    }
    owners.set(name, owner);
    await access(join(root, name, 'SKILL.md'));
    const manifest = await readFile(join(root, name, 'harness.yaml'), 'utf8');
    const verdict = validateHarnessManifest(manifest);
    if (!verdict.ok) throw new Error(`${owner}/${name}: ${verdict.problems.join('; ')}`);
    skills.push({ name, runtimes: verdict.manifest.runtimes });
  }
  return skills;
}
