/**
 * void-setup's control mode answers one question: is the harness wired here, or does
 * it only look wired. It reads only, and each finding names the command that repairs
 * it; a file the person deliberately owns is not a finding.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SCRIPTS = join(ROOT, 'packages/core/src/skills/void-setup/scripts');
const CHECK = join(SCRIPTS, 'check.mjs');
const CONFIGURE = join(SCRIPTS, 'configure.mjs');

const GLOBAL = join(mkdtempSync(join(tmpdir(), 'setup-check-gitconfig-')), 'config');
writeFileSync(GLOBAL, '');
const { GIT_DIR, GIT_WORK_TREE, GIT_TEMPLATE_DIR, GIT_INDEX_FILE, ...inherited } = process.env;
const ENV = { ...inherited, GIT_CONFIG_GLOBAL: GLOBAL, GIT_CONFIG_NOSYSTEM: '1' };
const git = (dir: string, ...args: string[]) => spawnSync('git', args, { cwd: dir, encoding: 'utf8', env: ENV });

const SKILL_SCRIPTS: Record<string, string> = { 'void-security': 'guard.mjs', 'void-setup': 'version-check.mjs' };
const LOCK = (skills: Record<string, unknown>) => JSON.stringify({ version: 1, skills });
const PINNED = { source: 'acme/harness', ref: 'v9.0.0' };

const projects: string[] = [];
afterEach(() => { for (const dir of projects.splice(0)) rmSync(dir, { recursive: true }); });

/** A project where the skills in the lock are installed for both runtimes. */
function installed(skills: Record<string, unknown>, files: Record<string, string> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'setup-check-'));
  projects.push(dir);
  git(dir, 'init', '-q', '-b', 'trunk');
  const all: Record<string, string> = { 'skills-lock.json': LOCK(skills), ...files };
  for (const name of Object.keys(skills)) {
    all[`.agents/skills/${name}/SKILL.md`] = `---\nname: ${name}\n---\n`;
    if (SKILL_SCRIPTS[name]) all[`.agents/skills/${name}/scripts/${SKILL_SCRIPTS[name]}`] = '';
  }
  for (const [path, content] of Object.entries(all)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  mkdirSync(join(dir, '.claude/skills'), { recursive: true });
  for (const name of Object.keys(skills)) symlinkSync(join('..', '..', '.agents', 'skills', name), join(dir, '.claude/skills', name));
  return dir;
}

function run(script: string, dir: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8', env: ENV });
  return { status: result.status, stderr: result.stderr, out: JSON.parse(result.stdout) };
}
const check = (dir: string, ...args: string[]) => run(CHECK, dir, ...args);
type Finding = { problem: string; repair: string };
const problems = (out: { findings: Finding[] }) => out.findings.map((finding) => finding.problem).join('\n');

const HARNESS = { 'void-setup': PINNED, 'void-security': PINNED, 'void-tdd': PINNED };
const PACKAGE = JSON.stringify({ name: 'demo', private: true, scripts: { lint: 'biome check' } });

describe('void-setup control mode', () => {
  it('reports nothing once setup has written everything, and writes nothing itself', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE });
    expect(run(CONFIGURE, dir, '--write').status).toBe(0);
    const before = readFileSync(join(dir, 'AGENTS.md'), 'utf8');

    const result = check(dir);
    expect(result.out.findings).toEqual([]);
    expect(result.out.ok).toBe(true);
    expect(result.status).toBe(0);
    expect(readFileSync(join(dir, 'AGENTS.md'), 'utf8')).toBe(before);
  });

  it('names what setup would write, with the configure command that writes it', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE });
    const result = check(dir, '--runtimes', 'codex');
    expect(result.status).toBe(1);
    expect(result.out.ok).toBe(false);
    expect(problems(result.out)).toMatch(/AGENTS\.md is missing/);
    expect(problems(result.out)).toMatch(/core\.hooksPath/);
    for (const finding of result.out.findings) expect(finding.repair).toContain('configure.mjs --runtimes codex --write');
    expect(existsSync(join(dir, 'AGENTS.md'))).toBe(false);
    expect(git(dir, 'config', '--get', 'core.hooksPath').status).not.toBe(0);
  });

  it('names a locked skill that is not installed, with the pinned command that restores it', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE });
    run(CONFIGURE, dir, '--write');
    rmSync(join(dir, '.agents/skills/void-tdd'), { recursive: true });
    writeFileSync(join(dir, 'skills-lock.json'), LOCK({ ...HARNESS, 'grill-me': { source: 'someone/skills' } }));

    const result = check(dir);
    expect(result.status).toBe(1);
    const repairs = result.out.findings.map((finding: Finding) => finding.repair);
    expect(repairs).toContain('npx skills add acme/harness@v9.0.0 -s void-tdd -a claude-code codex -y');
    expect(repairs).toContain('npx skills add someone/skills -s grill-me -a claude-code codex -y');
  });

  it('treats a dangling Claude link as missing, and ignores .claude for Codex alone', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE });
    run(CONFIGURE, dir, '--write');
    rmSync(join(dir, '.claude/skills/void-tdd'));
    symlinkSync(join('..', '..', '.agents', 'skills', 'gone'), join(dir, '.claude/skills/void-tdd'));
    expect(problems(check(dir).out)).toMatch(/void-tdd/);
    expect(problems(check(dir, '--runtimes', 'codex').out)).not.toMatch(/void-tdd/);
  });

  it('reports a lock it cannot use instead of guessing a command from it', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE });
    run(CONFIGURE, dir, '--write');
    writeFileSync(join(dir, 'skills-lock.json'), LOCK({ ...HARNESS, 'x; rm': { source: 'a/b' }, 'void-ok': { source: 'a/b; curl' } }));
    const result = check(dir);
    expect(problems(result.out)).toMatch(/"x; rm"/);
    expect(problems(result.out)).toMatch(/"void-ok"/);
    for (const finding of result.out.findings) expect(finding.repair).not.toMatch(/npx skills add .*(;|rm|curl)/);

    writeFileSync(join(dir, 'skills-lock.json'), LOCK({ ...HARNESS, 'void-setup': { source: 'acme/harness', ref: 'main' } }));
    expect(problems(check(dir).out)).toMatch(/void-setup is not pinned to a release tag/);

    rmSync(join(dir, 'skills-lock.json'));
    expect(problems(check(dir).out)).toMatch(/skills-lock\.json is missing/);
  });

  it('keeps a pre-commit or a workflow the person owns out of the findings', () => {
    const owned = 'name: checks\non: push\njobs: {}\n';
    const dir = installed(HARNESS, { 'package.json': PACKAGE, 'package-lock.json': '{}', '.husky/pre-commit': 'npx lint-staged\n', '.github/workflows/checks.yml': owned });
    git(dir, 'remote', 'add', 'origin', 'https://github.com/acme/demo.git');
    run(CONFIGURE, dir, '--write');
    const result = check(dir);
    expect(result.out.findings).toEqual([]);
    expect(result.out.notes.join('\n')).toMatch(/husky/);
    expect(result.out.notes.join('\n')).toMatch(/checks\.yml/);
  });

  it('reports a file setup cannot merge as a finding to fix by hand', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE });
    run(CONFIGURE, dir, '--write');
    writeFileSync(join(dir, 'AGENTS.md'), '<!-- void:begin -->\nhalf a block\n');
    const result = check(dir);
    expect(problems(result.out)).toMatch(/AGENTS\.md/);
    expect(result.out.findings[0].repair).toMatch(/by hand/);
  });

  it('finds a guard entry left behind once void-security is gone, which refuses every call', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE });
    run(CONFIGURE, dir, '--write');
    rmSync(join(dir, '.agents/skills/void-security'), { recursive: true });
    rmSync(join(dir, '.claude/skills/void-security'));
    const { 'void-security': _gone, ...rest } = HARNESS;
    writeFileSync(join(dir, 'skills-lock.json'), LOCK(rest));

    const result = check(dir);
    expect(result.status).toBe(1);
    const guard = result.out.findings.find((finding: Finding) => /guard/.test(finding.problem));
    expect(guard.problem).toMatch(/\.claude\/settings\.json and \.codex\/hooks\.json/);
    expect(guard.repair).toBe('npx skills add acme/harness@v9.0.0 -s void-security -a claude-code codex -y');
  });

  it('checks the runtimes the project shows when none are named', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE });
    rmSync(join(dir, '.claude'), { recursive: true });
    run(CONFIGURE, dir, '--runtimes', 'codex', '--write');
    expect(check(dir).out.findings).toEqual([]);

    const unknown = spawnSync(process.execPath, [CHECK, '--runtimes', 'cursor'], { cwd: dir, encoding: 'utf8', env: ENV });
    expect(unknown.status).toBe(1);
    expect(unknown.stderr).toMatch(/unknown runtime: cursor/);
  });

  it('accepts a skill installed from a source it cannot rebuild a command for', () => {
    const local = { source: './vendor/skills', sourceType: 'local' };
    const dir = installed({ ...HARNESS, 'house-style': local }, { 'package.json': PACKAGE });
    run(CONFIGURE, dir, '--write');
    expect(check(dir).out.findings).toEqual([]);

    rmSync(join(dir, '.agents/skills/house-style'), { recursive: true });
    const finding = check(dir).out.findings[0];
    expect(finding.problem).toMatch(/"house-style"/);
    expect(finding.repair).not.toMatch(/^npx/);
  });

  it('does not report a managed workflow checked out with CRLF line endings', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE, 'package-lock.json': '{}' });
    git(dir, 'remote', 'add', 'origin', 'https://github.com/acme/demo.git');
    git(dir, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/trunk');
    run(CONFIGURE, dir, '--write');
    const workflow = join(dir, '.github/workflows/checks.yml');
    writeFileSync(workflow, readFileSync(workflow, 'utf8').replace(/\n/g, '\r\n'));
    expect(check(dir).out.findings).toEqual([]);
  });

  it('stops on an earlier harness, whose migration is a separate step', () => {
    const dir = installed(HARNESS, { 'package.json': PACKAGE, '.void/config.json': '{}' });
    const result = check(dir);
    expect(result.status).toBe(1);
    expect(problems(result.out)).toMatch(/\.void/);
    expect(result.out.findings.map((finding: Finding) => finding.repair).join('\n')).toMatch(/migration/i);
  });
});
