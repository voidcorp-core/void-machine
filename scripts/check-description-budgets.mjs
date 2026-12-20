#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../packages/cli/package.json', import.meta.url));
const { parseDocument } = require('yaml');

const target = Number.parseInt(process.argv[2] ?? '', 10);
const cap = Number.parseInt(process.argv[3] ?? '', 10);
// Optional: the most characters the skills the model sees may spend in its listing, name plus
// description each. Claude Code fits that listing into 1% of the context window and drops the
// descriptions of the least-used skills beyond it; agents are listed elsewhere and not counted.
const listingCap = process.argv[4] === undefined ? undefined : Number.parseInt(process.argv[4], 10);

if (
  !Number.isSafeInteger(target) || !Number.isSafeInteger(cap) || target < 1 || cap < target
  || (listingCap !== undefined && (!Number.isSafeInteger(listingCap) || listingCap < 1))
) {
  process.stderr.write('FAIL: invalid discovery description budget configuration\n');
  process.exitCode = 1;
} else {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;

  let failed = false;
  let listing = 0;
  for (const path of input.split('\n').filter((candidate) => candidate !== '')) {
    try {
      const source = await readFile(path, 'utf8');
      const isSpecialist = /(^|[\\/])specialists[\\/].+\.ya?ml$/i.test(path);
      const yaml = isSpecialist
        ? source
        : /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source)?.[1];
      if (yaml === undefined) throw new Error('leading YAML frontmatter is missing');

      const document = parseDocument(yaml, {
        strict: true,
        stringKeys: true,
        uniqueKeys: true,
        version: '1.2',
      });
      if (document.errors.length > 0) {
        throw new Error(document.errors.map((error) => error.message).join('; '));
      }
      const value = document.toJS({ maxAliasCount: 0 });
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new Error('frontmatter must resolve to a mapping');
      }
      const description = value.description;
      if (typeof description !== 'string' || description.trim() === '') {
        throw new Error('description must resolve to a non-empty string');
      }

      const length = description.trim().length;
      // A skill only a person launches is not in the model's listing (adr:d27ece75).
      const isSkill = /(^|[\\/])skills[\\/][^\\/]+[\\/]SKILL\.md$/.test(path);
      if (isSkill && value['disable-model-invocation'] !== true) {
        listing += String(value.name ?? '').length + length;
      }
      if (length > cap) {
        process.stderr.write(`    FAIL: ${path} description is ${length} chars (cap ${cap})\n`);
        failed = true;
      } else if (length > target) {
        process.stdout.write(
          `    NOTE: ${path} description is ${length} chars (target ${target}, cap ${cap})\n`,
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`    FAIL: ${path} description cannot be measured (${message})\n`);
      failed = true;
    }
  }

  if (listingCap !== undefined) {
    if (listing > listingCap) {
      process.stderr.write(`    FAIL: skill listing is ${listing} chars (cap ${listingCap})\n`);
      failed = true;
    } else {
      process.stdout.write(`    skill listing: ${listing} of ${listingCap} chars\n`);
    }
  }

  if (failed) process.exitCode = 1;
}
