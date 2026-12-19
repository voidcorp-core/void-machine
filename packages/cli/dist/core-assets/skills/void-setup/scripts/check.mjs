#!/usr/bin/env node
// Answers one question: is the harness wired in this project, or does it only look wired.
// Reads only. Each finding names the command that repairs it; the person runs it.
// A file the person deliberately owns is a note, not a finding.
// Usage: node <skill-directory>/scripts/check.mjs [--runtimes claude-code,codex]
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { option, plan, RUNTIMES } from './configure.mjs';

const SOURCE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;
const REF = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;
const SKILL = /^[a-z0-9][a-z0-9-]*$/;
const RELEASE_TAG = /^v\d+\.\d+\.\d+$/;
const FROM_START = 'Run void-setup from its first step: analyze.mjs prints the pinned install command.';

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
    const { source, ref } = entry && typeof entry === 'object' ? entry : {};
    if (!SKILL.test(name) || typeof source !== 'string' || !SOURCE.test(source) || (ref !== undefined && (typeof ref !== 'string' || !REF.test(ref)))) {
      findings.push({ problem: `skills-lock.json entry ${JSON.stringify(name)} is not a valid skill source`, repair: 'Fix or remove that entry by hand, then run check again.' });
      continue;
    }
    const places = [join('.agents', 'skills', name, 'SKILL.md')];
    if (runtimes.includes('claude-code')) places.push(join('.claude', 'skills', name, 'SKILL.md'));
    if (places.every((place) => existsSync(join(root, place)))) continue;
    const spec = ref === undefined ? source : `${source}@${ref}`;
    missing.set(spec, [...(missing.get(spec) ?? []), name]);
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

function projectFindings(root, runtimes, here, notes) {
  let result;
  try {
    result = plan(root, runtimes, here);
  } catch (error) {
    const repair = existsSync(join(root, '.void'))
      ? 'Migration from the earlier harness is a separate step; ask the person before any change.'
      : 'Run check from the repository root with --runtimes claude-code, codex or both.';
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
export function check(projectRoot, runtimes, here) {
  const root = realpathSync(projectRoot);
  const notes = [];
  const findings = [...projectFindings(root, runtimes, here, notes), ...skillFindings(root, runtimes)];
  return { ok: findings.length === 0, findings, notes };
}

function main() {
  let result;
  try {
    result = check(process.cwd(), option('--runtimes') ?? [...RUNTIMES], dirname(fileURLToPath(import.meta.url)));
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
