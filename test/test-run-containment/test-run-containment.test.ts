import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

describe('the Vitest process boundary', () => {
  it('routes home, temporary files and Void global state into one run-owned root', () => {
    const root = process.env['VOID_TEST_RUN_ROOT'];

    expect(root).toBeDefined();
    if (root === undefined) return;

    expect(resolve(tmpdir())).toBe(resolve(join(root, 'tmp')));
    expect(resolve(homedir())).toBe(resolve(join(root, 'home')));
    expect(resolve(process.env['VOID_GLOBAL_DIR'] ?? '')).toBe(
      resolve(join(root, 'void-global')),
    );
  });

  it('keeps a default hook refusal journal in the run-owned project', () => {
    const root = process.env['VOID_TEST_RUN_ROOT'];
    expect(root).toBeDefined();
    if (root === undefined) return;
    const bundle = fileURLToPath(new URL('../../packages/core/dist/hooks/_void-hook.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [bundle, 'enforce', 'protected-file', 'claude'], {
      input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '.env', content: 'fixture' } }),
      encoding: 'utf8',
    });
    expect(result.status).toBe(2);
    const runs = join(root, 'project', '.void', 'machine', 'runs');
    expect(existsSync(runs), 'the hook journal must stay outside the source checkout').toBe(true);
    const events = readdirSync(runs).flatMap(mission =>
      readFileSync(join(runs, mission, 'events.jsonl'), 'utf8').trim().split('\n')
        .map(line => JSON.parse(line) as { kind: string; subject: string }));
    expect(events).toContainEqual(expect.objectContaining({ kind: 'hook.completed', subject: 'hook:protected-file' }));
  });
});
