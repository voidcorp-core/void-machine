#!/usr/bin/env node
// Does this checkout install cleanly through the skills installer?
//
// void-harness 9 distributes skills with `npx skills`: one canonical copy per
// skill in .agents/skills, a relative link from .claude/skills, and
// skills-lock.json pinning each skill. A real probe of skills 1.11.0 showed the
// installer also links agents nobody selected when `-a` is omitted, and that
// the path it picks follows .claude-plugin/marketplace.json. This check installs
// the checkout into a scratch project with the pinned installer and judges the
// layout a consumer would commit. It needs the npm registry, so it is not part
// of `pnpm test`; the pure judgement below is.
//
// Usage: node scripts/check-skills-install.mjs
// Exit: 0 conforming, 1 violations (project kept), 2 installer unavailable.

import { spawnSync } from 'node:child_process';
import {
  existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, statSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const INSTALLER = 'skills@1.11.0';
export const AGENTS = ['claude-code', 'codex'];
const PROJECT_ENTRIES = new Set(['.agents', '.claude', '.git', 'skills-lock.json']);

/** Every way an installed project differs from the layout a consumer should commit. */
export function installViolations({ expected, canonical, claudeLinks, lock, topLevel, executables }) {
  const violations = [];
  const expectedSet = new Set(expected);
  const canonicalSet = new Set(canonical);
  for (const name of expected) {
    if (!canonicalSet.has(name)) violations.push(`missing canonical copy: ${name}`);
  }
  for (const name of canonical) {
    if (!expectedSet.has(name)) violations.push(`unexpected canonical copy: ${name}`);
  }
  for (const name of canonical) {
    const target = claudeLinks[name];
    if (target === undefined || target === null) violations.push(`claude entry is not a link: ${name}`);
    else if (target !== `../../.agents/skills/${name}`) {
      violations.push(`claude link does not point at its canonical copy: ${name}`);
    }
  }
  if (lock.version !== 2) violations.push(`lock version is ${lock.version}, expected 2`);
  const locked = lock.skills ?? {};
  for (const name of canonical) {
    if (!(name in locked)) violations.push(`lock entry missing: ${name}`);
    else if (!locked[name].computedHash) violations.push(`lock entry without hash: ${name}`);
  }
  for (const name of Object.keys(locked)) {
    if (!canonicalSet.has(name)) violations.push(`lock entry for an uninstalled skill: ${name}`);
  }
  for (const entry of topLevel) {
    if (!PROJECT_ENTRIES.has(entry)) violations.push(`unexpected project entry: ${entry}`);
  }
  for (const [path, mode] of Object.entries(executables)) {
    if (mode.source && !mode.installed) violations.push(`executable bit lost: ${path}`);
  }
  return violations;
}

const isExecutable = path => (statSync(path).mode & 0o111) !== 0;

function filesUnder(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? filesUnder(join(dir, entry.name), relative) : [relative];
  });
}

/** Skill directories the installer discovers: each marketplace plugin's skills/<name>/SKILL.md. */
function shippedSkills(root) {
  const marketplace = JSON.parse(readFileSync(join(root, '.claude-plugin/marketplace.json'), 'utf8'));
  const skills = new Map();
  for (const plugin of marketplace.plugins) {
    const base = join(root, plugin.source, 'skills');
    if (!existsSync(base)) continue;
    for (const name of readdirSync(base)) {
      if (existsSync(join(base, name, 'SKILL.md'))) skills.set(name, join(base, name));
    }
  }
  return skills;
}

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const shipped = shippedSkills(root);
  const project = mkdtempSync(join(tmpdir(), 'skills-install-'));
  spawnSync('git', ['init', '-q'], { cwd: project });
  const result = spawnSync('npx', ['-y', INSTALLER, 'add', root, '-s', '*', '-a', ...AGENTS, '-y'], {
    cwd: project, encoding: 'utf8', shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    process.stderr.write(`installer unavailable or failed (${result.status ?? result.error?.code})\n`);
    process.exit(2);
  }
  const canonicalDir = join(project, '.agents/skills');
  const claudeDir = join(project, '.claude/skills');
  const canonical = existsSync(canonicalDir) ? readdirSync(canonicalDir) : [];
  const claudeLinks = Object.fromEntries(canonical.map(name => {
    const entry = lstatSync(join(claudeDir, name), { throwIfNoEntry: false });
    if (!entry) return [name, undefined];
    return [name, entry.isSymbolicLink() ? readlinkSync(join(claudeDir, name)) : null];
  }));
  const lockPath = join(project, 'skills-lock.json');
  const lock = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, 'utf8')) : {};
  const executables = {};
  for (const [name, source] of shipped) {
    for (const file of filesUnder(source)) {
      const installed = join(canonicalDir, name, file);
      if (isExecutable(join(source, file))) {
        executables[`${name}/${file}`] = { source: true, installed: existsSync(installed) && isExecutable(installed) };
      }
    }
  }
  const violations = installViolations({
    expected: [...shipped.keys()], canonical, claudeLinks, lock,
    topLevel: readdirSync(project), executables,
  });
  for (const violation of violations) process.stderr.write(`${violation}\n`);
  process.stdout.write(`${INSTALLER}: ${canonical.length} skills installed, ${violations.length} violation(s)\n`);
  if (violations.length) {
    process.stderr.write(`project kept for inspection: ${project}\n`);
    process.exit(1);
  }
  rmSync(project, { recursive: true });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
