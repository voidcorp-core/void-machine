import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

// The guard runs through the exact commands void-setup writes, in a real shell,
// against a project laid out the way the skills installer leaves it.
const SKILL = join(import.meta.dirname, '../../packages/core/src/skills/void-security');
const HOOKS = JSON.parse(readFileSync(join(SKILL, 'scripts/guard-hooks.json'), 'utf8'));
type Runtime = 'claude' | 'codex';
const RUNTIMES: readonly Runtime[] = ['claude', 'codex'];
const command = (runtime: Runtime): string => HOOKS[runtime].PreToolUse[0].hooks[0].command;

// Built at runtime so this file never holds a literal credential.
const PLANTED = `sk_live_${'Q7'.repeat(12)}`;
const AWS_KEY = `AKIA${'Z'.repeat(16)}`;
const ENV = '.env';

const projects: string[] = [];
afterEach(() => {
  for (const dir of projects.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function project(install = true): string {
  const dir = mkdtempSync(join(tmpdir(), 'secret-guard-'));
  projects.push(dir);
  mkdirSync(join(dir, '.git'));
  mkdirSync(join(dir, 'apps/web'), { recursive: true });
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, ENV), `PAYMENT_KEY=${PLANTED}\n`);
  writeFileSync(join(dir, 'src/app.ts'), 'export const app = 1;\n');
  symlinkSync(ENV, join(dir, 'notes.txt'));
  if (install) {
    const scripts = join(dir, '.agents/skills/void-security/scripts');
    mkdirSync(scripts, { recursive: true });
    copyFileSync(join(SKILL, 'scripts/guard.mjs'), join(scripts, 'guard.mjs'));
  }
  return dir;
}

interface Run { readonly status: number | null; readonly stdout: string; readonly stderr: string }

function run(runtime: Runtime, cwd: string, payload: unknown): Run {
  const input = typeof payload === 'string' ? payload : JSON.stringify({ cwd, ...payload as object });
  const result = spawnSync('/bin/sh', ['-c', command(runtime)], { cwd, input, encoding: 'utf8' });
  expect(`${result.stdout}${result.stderr}`).not.toContain(PLANTED);
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function reason(runtime: Runtime, result: Run): string | undefined {
  if (runtime === 'claude') return result.status === 2 ? result.stderr : undefined;
  expect(result.status).toBe(0);
  if (result.stdout.trim() === '') return undefined;
  const output = JSON.parse(result.stdout).hookSpecificOutput;
  return output.permissionDecision === 'deny' ? output.permissionDecisionReason : undefined;
}

const read = (path: string) => ({ tool_name: 'Read', tool_input: { file_path: path } });
const shell = (runtime: Runtime, text: string) => (runtime === 'claude'
  ? { tool_name: 'Bash', tool_input: { command: text } }
  : { tool_name: 'shell', tool_input: { command: ['bash', '-lc', text] } });
const write = (path: string, content: string) => ({ tool_name: 'Write', tool_input: { file_path: path, content } });

describe.each(RUNTIMES)('secret guard through the %s hook command', (runtime) => {
  it('refuses to read a secret file from the root, a subdirectory and through a link', () => {
    const dir = project();
    expect(reason(runtime, run(runtime, dir, read(join(dir, ENV))))).toContain('SECRET_FILE_READ');
    expect(reason(runtime, run(runtime, join(dir, 'apps/web'), shell(runtime, `cat ../../${ENV}`))))
      .toContain('SECRET_FILE_READ');
    expect(reason(runtime, run(runtime, dir, read(join(dir, 'notes.txt'))))).toContain('SECRET_FILE_READ');
    expect(reason(runtime, run(runtime, dir, shell(runtime, `grep -r KEY .`)))).toContain('SECRET_READ_SCOPE');
  });

  it('refuses to write a secret file, by tool or by shell redirection', () => {
    const dir = project();
    expect(reason(runtime, run(runtime, dir, write(join(dir, `${ENV}.local`), 'A=1\n'))))
      .toContain('SECRET_FILE_WRITE');
    expect(reason(runtime, run(runtime, join(dir, 'apps/web'), shell(runtime, `echo A=1 > ${ENV}`))))
      .toContain('SECRET_FILE_WRITE');
    expect(reason(runtime, run(runtime, dir, write(join(dir, 'deploy/id_ed25519'), 'key\n'))))
      .toContain('SECRET_FILE_WRITE');
  });

  it('refuses secret content and names the line, never the value', () => {
    const dir = project();
    const refused = reason(runtime, run(runtime, dir, write(join(dir, 'src/config.ts'), `export const k = '${AWS_KEY}';\n`)));
    expect(refused).toContain('SECRET_IN_CONTENT');
    expect(refused).toContain('src/config.ts:1');
    expect(refused).not.toContain(AWS_KEY);
  });

  it('lets ordinary reads, writes and commands through silently', () => {
    const dir = project();
    for (const payload of [
      read(join(dir, 'src/app.ts')),
      write(join(dir, `${ENV}.example`), 'PAYMENT_KEY=\n'),
      write(join(dir, 'src/app.ts'), 'export const app = 2;\n'),
      shell(runtime, 'ls src'),
    ]) {
      const result = run(runtime, join(dir, 'apps/web'), payload);
      expect(result.status).toBe(0);
      expect(result.stdout).toBe('');
      expect(result.stderr).toBe('');
    }
  });

  it('fails closed when the script is missing or the input is not a tool call, echoing none of it', () => {
    expect(reason(runtime, run(runtime, project(false), read('src/app.ts')))).toContain('SECRET_GUARD_MISSING');
    expect(reason(runtime, run(runtime, project(), 'not json'))).toContain('SECRET_GUARD_FAILED: INVALID_JSON');
    expect(reason(runtime, run(runtime, project(), `{"tool_input": "${PLANTED}`))).toContain('INVALID_JSON');
  });
});

describe('secret guard hook declarations', () => {
  it('runs the same loader for both runtimes, free of shell expansion characters', () => {
    const loader = (runtime: Runtime) => command(runtime).slice(0, -` ${runtime}`.length);
    expect(loader('claude')).toBe(loader('codex'));
    expect(command('claude')).not.toMatch(/[$`%]/);
  });

  it.each([
    [['bash', '-c', '--', `cat ${ENV}`]],
    [['bash', '-c', '-e', `cat ${ENV}`]],
    [['bash', '-c', 'cat "$1"', '_', ENV]],
    [['bash', '-c', 'echo A=1 > "$1"', '_', ENV]],
  ])('refuses a Codex shell argv that reaches a secret file: %j', (argv) => {
    const dir = project();
    expect(reason('codex', run('codex', dir, { tool_name: 'shell', tool_input: { command: argv } })))
      .toMatch(/SECRET_FILE_(?:READ|WRITE)/);
  });

  it('refuses a Claude MultiEdit that writes a key', () => {
    const dir = project();
    const payload = {
      tool_name: 'MultiEdit',
      tool_input: { file_path: join(dir, 'src/app.ts'), edits: [{ old_string: '1', new_string: `'${AWS_KEY}'` }] },
    };
    expect(reason('claude', run('claude', dir, payload))).toContain('SECRET_IN_CONTENT');
    expect(HOOKS.claude.PreToolUse[0].matcher.split('|')).toContain('MultiEdit');
  });

  it('keeps the loader refusal ASCII when the session directory is not', () => {
    const dir = join(project(false), 'données');
    mkdirSync(dir);
    const output = run('codex', dir, read('src/app.ts')).stdout;
    expect(output).toMatch(/^[\x20-\x7e\n]*$/);
    expect(reason('codex', run('codex', dir, read('src/app.ts')))).toContain('SECRET_GUARD_MISSING');
  });

  it('refuses a Codex patch that adds a secret file', () => {
    const dir = project();
    const patch = `*** Begin Patch\n*** Add File: config/${ENV}\n+A=1\n*** End Patch\n`;
    const refused = reason('codex', run('codex', dir, { tool_name: 'apply_patch', tool_input: { input: patch } }));
    expect(refused).toContain('SECRET_FILE_WRITE');
  });
});
