import { mkdtempSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autopilot, type AutopilotCommandContext, readsStdin, runAutopilotCommand, SUBCOMMANDS } from './autopilot.js';

import * as review from './autopilot-review.js';

const NOW = '2026-09-24T12:00:00.000Z';

function context(): AutopilotCommandContext {
  const root = mkdtempSync(join(tmpdir(), 'vh-autopilot-command-'));
  const refuse = (): string => {
    throw new Error('this boundary test reaches no runner');
  };
  return { root, now: NOW, gh: refuse, git: refuse };
}

describe('runAutopilotCommand boundary', () => {
  it('refuses invocation-scoped merge authority', () => {
    const result = runAutopilotCommand(['next', '--auto-merge'], '{}', context());

    expect(result.exitCode).toBe(2);
    expect(result.stderr).toMatch(/--auto-merge[\s\S]*autopilot merges --by-human/i);
  });

  it.each([
    [[], /without a subcommand/],
    [['teleport'], /teleport/],
    // The cluster engine's subcommands are gone, not silently rerouted.
    [['plan'], /no 'plan' subcommand/],
    [['reconcile'], /no 'reconcile' subcommand/],
  ])('refuses an unroutable argv %j', (argv, message) => {
    const result = runAutopilotCommand(argv, '', context());

    expect(result).toMatchObject({ exitCode: 2, stdout: '' });
    expect(result.stderr).toMatch(message);
  });

  it('prints usage without reading stdin', () => {
    const result = runAutopilotCommand(['--help'], 'not json');

    expect(result).toMatchObject({ exitCode: 0, stderr: '' });
    expect(result.stdout).toContain('autopilot next');
  });

  it('needs an execution context for every command that reads the checkout', () => {
    expect(runAutopilotCommand(['next'], '{}').stderr).toMatch(/project root and a clock/);
    expect(runAutopilotCommand(['judgment', 'conflict-class'], 'not json').stderr).toMatch(/not valid JSON/);
  });

  it('names the complete command surface when routing fails', () => {
    const result = runAutopilotCommand(['nonesuch'], '', context());

    for (const name of Object.keys(SUBCOMMANDS)) expect(result.stderr).toContain(name);
  });

  it('marks as reading a pipe exactly the commands that parse one', () => {
    const readers = Object.entries(SUBCOMMANDS).filter(([, mode]) => mode === 'reads-stdin').map(([name]) => name);
    expect(readers.sort()).toEqual(['judgment', 'next']);
    for (const name of readers) expect(readsStdin([name])).toBe(true);
  });
});

describe('autopilot review worktree environment', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'vh-autopilot-review-env-'));
    vi.spyOn(process, 'cwd').mockReturnValue(root);
    vi.spyOn(review, 'reviewCommand').mockResolvedValue({ value: {}, human: '' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  });

  it.each([
    { label: 'unset overrides', xdg: undefined, override: undefined,
      expected: join(homedir(), '.local', 'share', 'git-worktrees') },
    { label: 'empty overrides', xdg: '', override: '',
      expected: join(homedir(), '.local', 'share', 'git-worktrees') },
    { label: 'empty worktree override with custom data home', xdg: '/custom-data', override: '',
      expected: join('/custom-data', 'git-worktrees') },
    { label: 'empty data home with unset worktree override', xdg: '', override: undefined,
      expected: join(homedir(), '.local', 'share', 'git-worktrees') },
    { label: 'custom data home', xdg: '/custom-data', override: undefined,
      expected: join('/custom-data', 'git-worktrees') },
    { label: 'explicit worktree override', xdg: '', override: '/custom-worktrees',
      expected: '/custom-worktrees' },
    { label: 'nonempty whitespace override', xdg: '/custom-data', override: ' ',
      expected: ' ' },
  ])('selects the durable review root for $label', async ({ xdg, override, expected }) => {
    vi.stubEnv('XDG_DATA_HOME', xdg);
    vi.stubEnv('VOID_WORKTREES', override);

    await autopilot(['review', '--ticket', 'DEV-42', '--pr', '1', '--head', 'a'.repeat(40), '--round', '1']);

    expect(review.reviewCommand).toHaveBeenCalledOnce();
    expect(review.reviewCommand).toHaveBeenCalledWith(expect.any(Array),
      expect.objectContaining({ root, worktrees: expected }));
  });
});
