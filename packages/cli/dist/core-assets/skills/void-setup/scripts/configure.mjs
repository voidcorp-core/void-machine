#!/usr/bin/env node
// Writes what the harness needs in a project after the person agrees: the managed
// instructions block, the project doctrine, the two agent hooks, the Git pre-commit and the CI. Without --write
// it only reports what it would do. A second run completes without overwriting.
// Usage: node <skill-directory>/scripts/configure.mjs [--runtimes claude-code,codex] [--write]
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MANAGED, WORKFLOW_FILE, workflow } from './ci.mjs';
import { EMPTY_BLOCK, existingManager, HOOK_FILE, HOOKS_DIR, hooksPathChange, precommitBlock, readPackage, SHELL_MARKERS } from './git.mjs';

export const RUNTIMES = ['claude-code', 'codex'];
const BEGIN = '<!-- void:begin -->';
const END = '<!-- void:end -->';

const AGENTS_BLOCK = `${BEGIN}
## Harness

Managed by \`void-setup\`; write your own instructions outside this block.

1. Safety, then performance, then developer experience: when two collide, the first wins.
2. Sketch network, disk, memory and CPU costs before a non-trivial design.
3. Ship complete: tests, types, error and loading states, and dark mode when the interface has one.
4. Economy of means: no feature-flag service, no layer without a responsibility of its own.
5. No decorative em dashes or emojis.
6. Read \`PROJECT-DOCTRINE.md\` at the start of every session. A new project rule goes through \`void-learn\`.
7. Invoke a skill by its name: \`/void-implement\` in Claude Code, \`$void-implement\` in Codex.
${END}`;

const CLAUDE_BLOCK = `${BEGIN}\n@AGENTS.md\n@PROJECT-DOCTRINE.md\n${END}`;

const DOCTRINE = `# PROJECT-DOCTRINE.md

What is true of this project and cannot be read from the code: its vocabulary, the
trade-offs already settled, the rules it has paid for. Every session reads this file,
so keep only what is worth reading every time.

This file is yours: \`void-setup\` creates it once and never overwrites it.
Say a rule out loud ("always X here", "never Y") and \`void-learn\` proposes the
wording, waits for your yes, then writes it here.
`;

// Each declaration names the installed script its loader runs: an entry is the
// harness's own when its command names that script, whatever its matcher.
const HOOKS = [
  { skill: 'void-security', script: 'guard.mjs', declarations: 'guard-hooks.json', failsClosed: true },
  { skill: 'void-setup', script: 'version-check.mjs', declarations: 'version-hooks.json', failsClosed: false },
];

export const TARGETS = {
  'claude-code': { path: '.claude/settings.json', key: 'claude' },
  codex: { path: '.codex/hooks.json', key: 'codex' },
};

export const scriptMarker = (skill, script) => `p.join('.agents','skills','${skill}','scripts','${script}')`;

/** Inserts or refreshes the managed block in the file's own line ending; the text outside it is kept. */
export function mergeBlock(text, block, { begin = BEGIN, end = END } = {}) {
  if (text === null) return { text: `${block}\n` };
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const own = block.split('\n').join(eol);
  const begins = text.split(begin).length - 1;
  const ends = text.split(end).length - 1;
  if (begins === 0 && ends === 0) {
    const body = text.replace(/(\r?\n)*$/, '');
    return { text: body === '' ? `${own}${eol}` : `${body}${eol}${eol}${own}${eol}` };
  }
  const start = text.indexOf(begin);
  const stop = text.indexOf(end);
  if (begins !== 1 || ends !== 1 || stop < start) return { error: 'managed block markers are unbalanced; fix them by hand' };
  return { text: text.slice(0, start) + own + text.slice(stop + end.length) };
}

/** Key order carries no meaning in settings, so equality ignores it. */
const canonical = (value) => JSON.stringify(value, (_key, item) => (item && typeof item === 'object' && !Array.isArray(item)
  ? Object.fromEntries(Object.keys(item).sort().map((key) => [key, item[key]]))
  : item));

const ownedBy = (markers) => (handler) =>
  typeof handler?.command === 'string' && markers.some((marker) => handler.command.includes(marker));

/** Replaces the harness's entries for each declared event and keeps every other entry. */
export function mergeHooks(config, declared) {
  const hooks = { ...(config.hooks ?? {}) };
  for (const [event, groups] of Object.entries(declared)) {
    const current = Array.isArray(hooks[event]) ? hooks[event] : [];
    const markers = groups.flatMap((group) => group.hooks.map((handler) => handler.command.match(/p\.join\('\.agents',[^)]*\)/)?.[0]))
      .filter(Boolean);
    const owned = ownedBy(markers);
    const same = groups.every((group) => current.some((existing) => canonical(existing) === canonical(group)));
    const stale = current.some((group) => group.hooks.some(owned)
      && !groups.some((declaredGroup) => canonical(declaredGroup) === canonical(group)));
    if (same && !stale) continue;
    const kept = current
      .map((group) => ({ ...group, hooks: group.hooks.filter((handler) => !owned(handler)) }))
      .filter((group) => group.hooks.length > 0);
    hooks[event] = [...kept, ...groups];
  }
  return { ...config, hooks };
}

/** A link anywhere under the root, dangling or not, would send the write elsewhere. */
function readText(root, path) {
  const parts = path.split('/');
  for (let depth = 1; depth <= parts.length; depth += 1) {
    let stat;
    try {
      stat = lstatSync(join(root, ...parts.slice(0, depth)));
    } catch (error) {
      if (error.code === 'ENOENT') return { text: null };
      throw error;
    }
    if (stat.isSymbolicLink()) return { error: `${parts.slice(0, depth).join('/')} is a symbolic link; edit its target by hand` };
  }
  return { text: readFileSync(join(root, path), 'utf8') };
}

/** Settings this script cannot merge without dropping the person's entries are left alone. */
function hooksShapeError(config, events) {
  if (config === null || typeof config !== 'object' || Array.isArray(config)) return 'does not hold a JSON object';
  if (config.hooks === undefined) return null;
  if (config.hooks === null || typeof config.hooks !== 'object' || Array.isArray(config.hooks)) return 'does not hold a hooks object';
  for (const event of events) {
    const groups = config.hooks[event];
    if (groups === undefined) continue;
    if (!Array.isArray(groups)) return `hooks.${event} is not a list`;
    if (!groups.every((group) => group && typeof group === 'object' && Array.isArray(group.hooks))) {
      return `hooks.${event} holds a group without a hooks list`;
    }
  }
  return null;
}

function textChange(root, path, desired) {
  const current = readText(root, path);
  if (current.error) return { path, action: 'skip', reason: current.error };
  const merged = desired(current.text);
  if (merged.error) return { path, action: 'skip', reason: merged.error };
  if (merged.text === current.text) return { path, action: 'unchanged' };
  return { path, action: current.text === null ? 'create' : 'update', content: merged.text };
}

function hookChange(root, here, runtime, notes) {
  const { path, key } = TARGETS[runtime];
  const declared = {};
  for (const hook of HOOKS) {
    if (!existsSync(join(root, '.agents', 'skills', hook.skill, 'scripts', hook.script))) {
      if (hook.failsClosed) {
        notes.push(`${hook.skill} is not installed in .agents/skills: setup does not wire its guard, and an entry `
          + `already in ${path} refuses every call until it is installed.`);
      }
      continue;
    }
    const file = join(here, '..', '..', hook.skill, 'scripts', hook.declarations);
    const events = JSON.parse(readFileSync(file, 'utf8'))[key];
    for (const [event, groups] of Object.entries(events)) {
      if (!groups.every((group) => group.hooks.every((handler) => handler.command.includes(scriptMarker(hook.skill, hook.script))))) {
        throw new Error(`${hook.declarations} does not run ${hook.skill}/scripts/${hook.script}`);
      }
      declared[event] = [...(declared[event] ?? []), ...groups];
    }
  }
  if (Object.keys(declared).length === 0) return { path, action: 'skip', reason: 'no hook script is installed in .agents/skills' };
  return textChange(root, path, (text) => {
    let config = {};
    if (text !== null) {
      try { config = JSON.parse(text); } catch { return { error: 'is not valid JSON; fix it, then run again' }; }
      const shape = hooksShapeError(config, Object.keys(declared));
      if (shape) return { error: `${shape}; fix it, then run again` };
    }
    const merged = mergeHooks(config, declared);
    if (text !== null && canonical(merged) === canonical(config)) return { text };
    return { text: `${JSON.stringify(merged, null, 2)}\n` };
  });
}

function precommitChanges(root, notes) {
  const pkg = readPackage(root);
  const block = precommitBlock(pkg, readdirSync(root));
  if (block === null) {
    const earlier = readText(root, HOOK_FILE);
    if (earlier.text?.includes(SHELL_MARKERS.begin)) {
      notes.push('There is no lint or typecheck script in package.json any more: the managed pre-commit block runs nothing.');
      return [textChange(root, HOOK_FILE, (text) => mergeBlock(text, EMPTY_BLOCK, SHELL_MARKERS))];
    }
    notes.push('There is no lint or typecheck script in package.json, so no Git pre-commit is proposed.');
    return [];
  }
  const manager = existingManager(root, pkg);
  if (manager) return [{ path: HOOK_FILE, action: 'skip', reason: manager, kept: true }];
  let hook = textChange(root, HOOK_FILE, (text) => (text === null ? { text: `#!/bin/sh\n${block}\n` } : mergeBlock(text, block, SHELL_MARKERS)));
  if (hook.action === 'skip') return [hook];
  if (hook.action === 'unchanged' && (statSync(join(root, HOOK_FILE)).mode & 0o111) === 0) hook = { path: HOOK_FILE, action: 'update' };
  notes.push(`core.hooksPath is a local Git setting: each clone runs \`git config core.hooksPath ${HOOKS_DIR}\` once; `
    + 'in a linked worktree it applies to every worktree of the repository.');
  return [{ ...hook, mode: 0o755 }, hooksPathChange(root)];
}

function ciChanges(root, notes) {
  const pkg = readPackage(root);
  if (pkg === null || typeof pkg !== 'object') {
    notes.push('There is no readable package.json, so no CI workflow is proposed.');
    return [];
  }
  const proposed = workflow(root, pkg, readdirSync(root), notes);
  if (proposed.reason) {
    notes.push(proposed.reason);
    return [];
  }
  const owned = `exists without its first ${MANAGED} line, so it belongs to the person`;
  // A checkout with core.autocrlf turns the managed file to CRLF; that is not a change.
  const same = (text) => text.replace(/\r\n/g, '\n') === proposed.text;
  const change = textChange(root, WORKFLOW_FILE, (text) => {
    if (text !== null && !text.startsWith(MANAGED)) return { error: owned };
    return { text: text !== null && same(text) ? text : proposed.text };
  });
  return [change.reason === owned ? { ...change, kept: true } : change];
}

export function plan(projectRoot, runtimes, here) {
  const root = realpathSync(projectRoot);
  if (!existsSync(join(root, '.git'))) throw new Error('run from the repository root, where .git is');
  if (existsSync(join(root, '.void'))) throw new Error('an earlier harness owns .void/ here; migrate it before setup');
  if (runtimes.length === 0) throw new Error('choose at least one runtime');
  for (const runtime of runtimes) {
    if (!RUNTIMES.includes(runtime)) throw new Error(`unknown runtime: ${runtime}`);
  }
  const notes = [];
  const changes = [textChange(root, 'AGENTS.md', (text) => mergeBlock(text, AGENTS_BLOCK))];
  if (runtimes.includes('claude-code')) changes.push(textChange(root, 'CLAUDE.md', (text) => mergeBlock(text, CLAUDE_BLOCK)));
  changes.push(textChange(root, 'PROJECT-DOCTRINE.md', (text) => ({ text: text ?? DOCTRINE })));
  for (const runtime of RUNTIMES.filter((name) => runtimes.includes(name))) changes.push(hookChange(root, here, runtime, notes));
  changes.push(...precommitChanges(root, notes));
  changes.push(...ciChanges(root, notes));
  if (runtimes.includes('codex')) notes.push('Codex runs project hooks only in a trusted project, after /hooks review.');
  if (runtimes.includes('claude-code')) notes.push('Claude Code reads new hooks at the next session start.');
  return { root, changes, notes };
}

export function option(name) {
  const at = process.argv.indexOf(name);
  if (at === -1) return null;
  const value = process.argv[at + 1];
  if (value === undefined || value.startsWith('--')) throw new Error(`${name} needs a comma-separated value`);
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

function main() {
  const write = process.argv.includes('--write');
  let result;
  try {
    result = plan(process.cwd(), option('--runtimes') ?? [...RUNTIMES], dirname(fileURLToPath(import.meta.url)));
  } catch (error) {
    process.stderr.write(`void-setup: ${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (write) {
    const failed = new Set();
    for (const change of result.changes) {
      if (change.action !== 'create' && change.action !== 'update') continue;
      if (change.requires && failed.has(change.requires)) {
        Object.assign(change, { action: 'skip', reason: `${change.requires} was not written` });
        continue;
      }
      try {
        if (change.apply) change.apply();
        if (change.content !== undefined) {
          mkdirSync(dirname(join(result.root, change.path)), { recursive: true });
          writeFileSync(join(result.root, change.path), change.content);
        }
        if (change.mode) chmodSync(join(result.root, change.path), change.mode);
      } catch (error) {
        Object.assign(change, { action: 'failed', reason: error.message });
        failed.add(change.path);
        process.exitCode = 1;
      }
    }
  }
  const changes = result.changes.map(({ content, apply, mode, requires, ...change }) => change);
  process.stdout.write(`${JSON.stringify({ write, changes, notes: result.notes }, null, 2)}\n`);
}

const invoked = process.argv[1] && existsSync(process.argv[1]) ? realpathSync(process.argv[1]) : null;
if (invoked === fileURLToPath(import.meta.url)) main();
