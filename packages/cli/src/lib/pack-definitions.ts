// Portable stack descriptors. Skill membership remains owned by source directories.
import * as z from 'zod';

const text = z.string().min(1);
const dependencyPattern = text.refine((pattern) => {
  try { new RegExp(pattern); return true; }
  catch { return false; }
}, 'Invalid regular expression');

const packDefinitionsSchema = z.array(z.strictObject({
  name: z.string().regex(/^harness-[a-z0-9]+(?:-[a-z0-9]+)*$/),
  label: text,
  description: text,
  signals: z.strictObject({
    rootFiles: z.array(text),
    workspaceFiles: z.array(text),
    dependencies: z.array(dependencyPattern),
  }),
})).superRefine((packs, context) => {
  const names = new Set<string>();
  for (const [index, pack] of packs.entries()) {
    if (names.has(pack.name)) context.addIssue({
      code: 'custom', path: [index, 'name'], message: `Duplicate pack identity: ${pack.name}`,
    });
    names.add(pack.name);
  }
});

export type PackDefinition = z.infer<typeof packDefinitionsSchema>[number];

export function parsePackDefinitions(input: unknown): PackDefinition[] {
  return packDefinitionsSchema.parse(input);
}
