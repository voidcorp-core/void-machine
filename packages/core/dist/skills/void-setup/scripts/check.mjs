#!/usr/bin/env node
// Answers one question: is the harness wired in this project, or does it only look wired.
// Reads only. Each finding names the command that repairs it; the person runs it.
// A file the person deliberately owns is a note, not a finding.
// Usage: node <skill-directory>/scripts/check.mjs [--runtimes claude-code,codex]
// Without --runtimes it checks the runtimes the project shows (.claude or CLAUDE.md, .codex).
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { option, plan, RUNTIMES, scriptMarker, TARGETS } from './configure.mjs';

const SOURCE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;
const REF = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const SKILL = /^[a-z0-9][a-z0-9-]*$/;
const RELEASE_TAG = /^v\d+\.\d+\.\d+$/;
const FROM_START = 'Run void-setup from its first step: analyze.mjs prints the pinned install command.';
const GUARD = join('.agents', 'skills', 'void-security', 'scripts', 'guard.mjs');

/** The `npx skills add` source of a lock entry, or null when check cannot rebuild one safely. */
function spec(entry) {
  const { source, ref } = entry && typeof entry === 'object' ? entry : {};
  if (typeof source !== 'string' || !SOURCE.test(source)) return null;
  if (ref === undefined) return source;
  return typeof ref === 'string' && REF.test(ref) ? `${source}@${ref}` : null;
}

/** Without --runtimes, the runtimes the project shows; both when it shows neither. */
export function projectRuntimes(root) {
  const found = [];
  if (existsSync(join(root, '.claude')) || existsSync(join(root, 'CLAUDE.md'))) found.push('claude-code');
  if (existsSync(join(root, '.codex'))) found.push('codex');
  return found.length > 0 ? found : [...RUNTIMES];
}

function lockedSkills(root) {
  let lock;
  try {
    lock = JSON.parse(readFileSync(join(root, 'skills-lock.json'), 'utf8'));
  } catch (error) {
    return { error: error.code === 'ENOENT' ? 'skills-lock.json is missing' : 'skills-lock.json is not valid JSON' };
  }
  const skills = lock?.skills;
  if (!skills || typeof skills !== 'object' || Array.isArray(skills)) return { error: 'skills-lock.json lists no skills' };
  return { skills };
}

function skillFindings(root, runtimes) {
  const locked = lockedSkills(root);
  if (locked.error) return [{ problem: locked.error, repair: FROM_START }];
  const findings = [];
  const missing = new Map();
  for (const [name, entry] of Object.entries(locked.skills)) {
    if (!SKILL.test(name)) {
      findings.push({ problem: `skills-lock.json entry ${JSON.stringify(name)} is not a skill name`, repair: 'Fix that entry by hand, then run check again.' });
      continue;
    }
    const places = [join('.agents', 'skills', name, 'SKILL.md')];
    if (runtimes.includes('claude-code')) places.push(join('.claude', 'skills', name, 'SKILL.md'));
    if (places.every((place) => existsSync(join(root, place)))) continue;
    const from = spec(entry);
    if (from === null) {
      findings.push({
        problem: `${JSON.stringify(name)} is in skills-lock.json but not installed, from a source check does not rebuild a command for`,
        repair: `Reinstall ${JSON.stringify(name)} from its source with npx skills add, then run check again.`,
      });
      continue;
    }
    missing.set(from, [...(missing.get(from) ?? []), name]);
  }
  for (const [spec, names] of missing) {
    findings.push({
      problem: `${names.join(', ')} ${names.length === 1 ? 'is' : 'are'} in skills-lock.json but not installed`,
      repair: ['npx', 'skills', 'add', spec, '-s', ...names, '-a', ...runtimes, '-y'].join(' '),
    });
  }
  if (!RELEASE_TAG.test(locked.skills['void-setup']?.ref ?? '')) {
    findings.push({ problem: 'void-setup is not pinned to a release tag in skills-lock.json, so no update notice can work', repair: FROM_START });
  }
  return findings;
}

/** A guard entry left behind after void-security went away refuses every tool call. */
function guardFindings(root, runtimes) {
  if (existsSync(join(root, GUARD))) return [];
  const marker = scriptMarker('void-security', 'guard.mjs');
  const files = runtimes.map((runtime) => TARGETS[runtime].path).filter((path) => {
    try {
      return readFileSync(join(root, path), 'utf8').includes(marker);
    } catch {
      return false;
    }
  });
  if (files.length === 0) return [];
  const from = spec(lockedSkills(root).skills?.['void-setup']);
  return [{
    problem: `${files.join(' and ')} run the void-security guard, which is not installed, so every tool call is refused`,
    repair: from === null
      ? `Install void-security again from the harness source, or remove its PreToolUse entry from ${files.join(' and ')} by hand.`
      : ['npx', 'skills', 'add', from, '-s', 'void-security', '-a', ...runtimes, '-y'].join(' '),
  }];
}

function projectFindings(root, runtimes, here, notes) {
  let result;
  try {
    result = plan(root, runtimes, here);
  } catch (error) {
    let repair = 'A harness skill is incomplete here: reinstall the harness with the pinned command analyze.mjs prints.';
    if (!existsSync(join(root, '.git'))) repair = 'Run check from the repository root, where .git is.';
    if (existsSync(join(root, '.void'))) repair = 'Migration from the earlier harness is a separate step; ask the person before any change.';
    return [{ problem: error.message, repair }];
  }
  const script = join(here, 'configure.mjs');
  const shown = relative(root, script);
  const configure = `node ${shown.startsWith('..') || isAbsolute(shown) ? script : shown} --runtimes ${runtimes.join(',')} --write`;
  const findings = [];
  for (const change of result.changes) {
    if (change.action === 'unchanged') continue;
    if (change.action === 'skip' && change.kept) notes.push(`${change.path}: ${change.reason}`);
    else if (change.action === 'skip') findings.push({ problem: `${change.path}: ${change.reason}`, repair: 'Fix it by hand, then run check again.' });
    else findings.push({ problem: `${change.path} is ${change.action === 'create' ? 'missing' : 'out of date'}`, repair: configure });
  }
  notes.push(...result.notes);
  return findings;
}

/** The findings, each with its repair command, and the notes worth relaying. */
export function check(projectRoot, requested, here) {
  const root = realpathSync(projectRoot);
  const runtimes = requested ?? projectRuntimes(root);
  for (const runtime of runtimes) {
    if (!RUNTIMES.includes(runtime)) throw new Error(`unknown runtime: ${runtime}`);
  }
  if (runtimes.length === 0) throw new Error('choose at least one runtime');
  const notes = [];
  const findings = [...projectFindings(root, runtimes, here, notes), ...guardFindings(root, runtimes), ...skillFindings(root, runtimes)];
  return { ok: findings.length === 0, findings, notes };
}

function main() {
  let result;
  try {
    result = check(process.cwd(), option('--runtimes'), dirname(fileURLToPath(import.meta.url)));
  } catch (error) {
    process.stderr.write(`void-setup: ${error.message}\n`);
    process.exitCode = 1;
    return;
  }
  if (!result.ok) process.exitCode = 1;
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

const invoked = process.argv[1] && existsSync(process.argv[1]) ? realpathSync(process.argv[1]) : null;
if (invoked === fileURLToPath(import.meta.url)) main();
