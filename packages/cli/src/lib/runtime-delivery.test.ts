import { chmodSync, statSync, cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { adapterFor } from './runtime-adapters.js';
import { PACKS, packDirForName } from './packs.js';
import { prepareInstallCommit } from './local-install.js';
import { buildInstallReceipt, encodeReceipt, INSTALL_RECEIPT_PATH } from './receipts.js';
import { commitFileTransaction } from './transaction.js';

it('reports the configured local runner missing even when a healthy marketplace cache exists', async () => {
  const root = mkdtempSync(join(tmpdir(), 'runner-local-health-'));
  try {
    const cache = join(root, 'cache');
    cpSync(resolve('packages/core/dist'), join(cache, 'voidcorp', 'harness', '3.8.0'), { recursive: true });
    mkdirSync(join(root, '.claude'), { recursive: true });
    writeFileSync(join(root, '.claude/settings.json'), JSON.stringify({ hooks: {
      PreToolUse: [{ hooks: [{ command: 'node "$CLAUDE_PROJECT_DIR/.void/hooks/_void-hook.mjs"' }] }],
    } }));
    const { checks } = await adapterFor('claude').inspect(root, { claudeCacheRoot: cache });
    expect(checks.find((check) => check.name === 'local assets')?.ok).toBe(false);
    expect(checks.some((check) => check.name === 'plugin cache')).toBe(false);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

describe.each(['claude', 'codex'] as const)('%s obsolete worker migration', runtime => {
  it.each([false, true])('removes only unchanged receipt-owned worker, edited=%s', async edited => {
    const root = mkdtempSync(join(tmpdir(), 'retired-worker-'));
    const stage = mkdtempSync(join(tmpdir(), 'retired-worker-stage-'));
    const path = '.void/hooks/_syntax-worker.cjs';
    const original = 'previous released worker\n';
    try {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), edited ? 'user modification\n' : original, { mode: 0o644 });
      mkdirSync(dirname(join(root, INSTALL_RECEIPT_PATH)), { recursive: true });
      writeFileSync(join(root, INSTALL_RECEIPT_PATH), encodeReceipt(buildInstallReceipt({
        version: '3.8.0', source: 'local', runtimes: [runtime],
        files: [{ path, content: Buffer.from(original), mode: 0o644 }],
      })));
      await adapterFor(runtime).wire({ stageRoot: stage, installRoot: root,
        sourceRoot: resolve('packages/cli/dist/core-assets'), enabledPlugins: ['harness'], enabledPacks: [],
        source: 'local', marketplaceRepo: 'test/harness', pinVersion: '0.0.0' });
      expect(existsSync(join(stage, path))).toBe(false);
      const prepared = await prepareInstallCommit({ projectRoot: root, stageRoot: stage,
        version: '3.8.1', source: 'local', runtimes: [runtime], force: false });
      await commitFileTransaction(root, prepared.mutations);
      expect(prepared.preserved).toEqual(edited ? [path] : []);
      expect(existsSync(join(root, path))).toBe(edited);
      if (edited) expect(readFileSync(join(root, path), 'utf8')).toBe('user modification\n');
      expect(prepared.receipt.files.some(file => file.path === path)).toBe(false);
      const inspected = await adapterFor(runtime).inspect(root);
      expect(inspected.checks.some(check => /syntax worker/i.test(check.name))).toBe(false);
      expect(inspected.checks.find(check => check.name === `${runtime} hook smoke`)?.ok).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(stage, { recursive: true, force: true });
    }
  });
});


describe.each([
  [['void-context'], 'void-checkpoint', undefined, 'core'],
  [['void-typescript-strict'], 'void-functional', undefined, 'core'],
  [['void-commit-discipline'], 'void-implement', undefined, 'core'],
  [['void-security-guidance', 'void-security-audit'], 'void-security', undefined, 'core'],
  [['void-service-package'], 'void-package-extraction', 'pack-monorepo', 'packs/pack-monorepo'],
  [['void-accessibility-check'], 'void-accessibility', 'pack-react', 'core'],
  [['void-drizzle-migration-safe'], 'void-migrations', 'pack-server', 'core'],
  [['void-background-job-pattern', 'void-webhook-handler-pattern'], 'void-async-safety', 'pack-server', 'core'],
  [['void-testing-server-modules'], 'void-tdd', 'pack-server', 'core'],
  [['void-testing'], 'void-tdd', undefined, 'core'],
  [['void-orchestrate'], 'void-implement', undefined, 'core'],
  [['void-verify'], 'void-implement', undefined, 'core'],
] as const)('%s retirement to %s', (retired, replacement, pack, replacementSource) => {
  describe.each(['claude', 'codex'] as const)('%s runtime', runtime => {
    const changes = pack && process.platform !== 'win32'
      ? ['unchanged', 'content', 'mode'] : ['unchanged', 'content'];
    it.each(changes)('removes only the unchanged owned skill, change=%s', async change => {
      const edited = change !== 'unchanged';
      const root = mkdtempSync(join(tmpdir(), 'retired-skill-'));
      const stage = mkdtempSync(join(tmpdir(), 'retired-skill-stage-'));
      const skills = runtime === 'claude' ? '.claude/skills' : '.agents/skills';
      const paths = retired.map(name => `${skills}/${name}/SKILL.md`);
      const original = 'previous released skill\n';
      // An alias does not grant ownership of another provider's bare skill name.
      const neighbor = `${skills}/${retired[0].replace(/^void-/, '')}/SKILL.md`;
      const checkpointPath = '.void/machine/checkpoint.md';
      const checkpoint = '## Open loops\n\n- Keep the manual correction and its unresolved question.\n';
      try {
        mkdirSync(dirname(join(root, checkpointPath)), { recursive: true });
        writeFileSync(join(root, checkpointPath), checkpoint);
        mkdirSync(dirname(join(root, neighbor)), { recursive: true });
        writeFileSync(join(root, neighbor), 'project skill\n');
        for (const path of paths) {
          mkdirSync(dirname(join(root, path)), { recursive: true });
          writeFileSync(join(root, path), change === 'content' ? 'user modification\n' : original, { mode: 0o644 });
          if (change === 'mode') chmodSync(join(root, path), 0o600);
        }
        mkdirSync(dirname(join(root, INSTALL_RECEIPT_PATH)), { recursive: true });
        writeFileSync(join(root, INSTALL_RECEIPT_PATH), encodeReceipt(buildInstallReceipt({
          version: '8.0.1', source: 'local', runtimes: [runtime],
          files: paths.map(path => ({ path, content: Buffer.from(original), mode: 0o644 })),
        })));
        await adapterFor(runtime).wire({ stageRoot: stage, installRoot: root,
          sourceRoot: resolve('packages/cli/dist/core-assets'), enabledPlugins: ['harness'],
          enabledPacks: pack ? PACKS.filter(item => packDirForName(item.name) === pack) : [],
          source: 'local', marketplaceRepo: 'test/harness', pinVersion: '0.0.0' });
        // Prove the selected pack is active, even when its replacement comes from core.
        const survivingPackSkills = pack ? readdirSync(resolve('packages/packs', pack, 'src/skills')) : [];
        for (const name of survivingPackSkills) {
          expect(existsSync(join(stage, skills, name, 'SKILL.md'))).toBe(true);
        }
        for (const path of paths) expect(existsSync(join(stage, path))).toBe(false);
        expect(readFileSync(join(stage, skills, replacement, 'SKILL.md'), 'utf8')).toBe(
          readFileSync(resolve(`packages/${replacementSource}/src/skills`, replacement, 'SKILL.md'), 'utf8'),
        );
        const prepared = await prepareInstallCommit({ projectRoot: root, stageRoot: stage,
          version: '8.0.1', source: 'local', runtimes: [runtime], force: false });
        await commitFileTransaction(root, prepared.mutations);
        expect([...prepared.preserved].sort()).toEqual(edited ? [...paths].sort() : []);
        for (const path of paths) {
          expect(existsSync(join(root, path))).toBe(edited);
          if (edited) {
            expect(readFileSync(join(root, path), 'utf8')).toBe(change === 'content' ? 'user modification\n' : original);
            if (change === 'mode') expect(statSync(join(root, path)).mode & 0o777).toBe(0o600);
          }
          expect(prepared.receipt.files.some(file => file.path === path)).toBe(false);
        }
        expect(prepared.receipt.files.some(file => file.path === `${skills}/${replacement}/SKILL.md`)).toBe(true);
        expect(readFileSync(join(root, neighbor), 'utf8')).toBe('project skill\n');
        expect(readFileSync(join(root, checkpointPath), 'utf8')).toBe(checkpoint);
        expect(prepared.receipt.files.some(file => file.path === checkpointPath)).toBe(false);
        const repeated = await prepareInstallCommit({ projectRoot: root, stageRoot: stage,
          version: '8.0.1', source: 'local', runtimes: [runtime], force: false });
        await commitFileTransaction(root, repeated.mutations);
        for (const path of paths) {
          expect(existsSync(join(root, path))).toBe(edited);
          if (edited) expect(readFileSync(join(root, path), 'utf8')).toBe(change === 'content' ? 'user modification\n' : original);
          if (change === 'mode') expect(statSync(join(root, path)).mode & 0o777).toBe(0o600);
          expect(repeated.receipt.files.some(file => file.path === path)).toBe(false);
        }
        expect(repeated.preserved).toEqual([]);
        expect(readFileSync(join(root, skills, replacement, 'SKILL.md'), 'utf8')).toBe(
          readFileSync(join(stage, skills, replacement, 'SKILL.md'), 'utf8'),
        );
        expect(repeated.receipt.files.some(file => file.path === `${skills}/${replacement}/SKILL.md`)).toBe(true);
        expect(readFileSync(join(root, neighbor), 'utf8')).toBe('project skill\n');
        expect(readFileSync(join(root, checkpointPath), 'utf8')).toBe(checkpoint);
        expect(repeated.receipt.files.some(file => file.path === checkpointPath)).toBe(false);
        expect(repeated.receipt.files.some(file => file.path === neighbor)).toBe(false);
      } finally {
        rmSync(root, { recursive: true, force: true });
        rmSync(stage, { recursive: true, force: true });
      }
    });
  });
});


describe.each([
  { retired: ['domain-architect', 'type-design-analyzer'], replacement: 'solution-architect', kind: 'agent' },
  { retired: ['migration-planner'], replacement: 'data-migration-engineer', kind: 'agent' },
  { retired: ['silent-failure-hunter'], replacement: 'independent-code-reviewer', kind: 'agent' },
  { retired: ['accessibility-specialist'], replacement: 'visual-craft-director', kind: 'agent' },
  { retired: ['pdf-specialist'], replacement: 'void-make-pdf', kind: 'skill' },
  { retired: ['code-explorer'], replacement: 'void-implement', kind: 'skill' },
  { retired: ['product-challenger'], replacement: 'void-brainstorm', kind: 'skill' },
])('$replacement role retirement', ({ retired, replacement: survivingRole, kind }) => {
  describe.each(['claude', 'codex'] as const)('%s runtime', runtime => {
    it.each(['intact', 'modified', 'unowned'] as const)(
      'preserves ownership through real adapter delivery for %s old roles', async state => {
        const root = mkdtempSync(join(tmpdir(), 'retired-role-'));
        const stage = mkdtempSync(join(tmpdir(), 'retired-role-stage-'));
        const directory = runtime === 'claude' ? '.claude/agents' : '.codex/agents';
        const extension = runtime === 'claude' ? 'md' : 'toml';
        const paths = retired.map(name => `${directory}/${name}.${extension}`);
        const original = 'previous released role\n';
        const content = state === 'modified' ? 'project customization\n' : original;
        const neighbor = `${directory}/private-architect.${extension}`;
        try {
          mkdirSync(join(root, directory), { recursive: true });
          for (const path of paths) writeFileSync(join(root, path), content, { mode: 0o644 });
          writeFileSync(join(root, neighbor), 'project role\n');
          const receipt = encodeReceipt(buildInstallReceipt({ version: '8.0.1', source: 'local',
            runtimes: [runtime], files: state === 'unowned' ? [] : paths.map(path => ({
              path, content: Buffer.from(original), mode: 0o644,
            })) }));
          mkdirSync(dirname(join(root, INSTALL_RECEIPT_PATH)), { recursive: true });
          writeFileSync(join(root, INSTALL_RECEIPT_PATH), receipt);
          await adapterFor(runtime).wire({ stageRoot: stage, installRoot: root,
            sourceRoot: resolve('packages/cli/dist/core-assets'), enabledPlugins: ['harness'], enabledPacks: [],
            source: 'local', marketplaceRepo: 'test/harness', pinVersion: '0.0.0' });
          for (const path of paths) expect(existsSync(join(stage, path))).toBe(false);
          const replacement = kind === 'skill'
            ? `${runtime === 'claude' ? '.claude' : '.agents'}/skills/${survivingRole}/SKILL.md`
            : `${directory}/${survivingRole}.${extension}`;
          expect(existsSync(join(stage, replacement))).toBe(true);
          const prepared = await prepareInstallCommit({ projectRoot: root, stageRoot: stage,
            version: '8.0.1', source: 'local', runtimes: [runtime], force: false });
          expect([...prepared.preserved].sort()).toEqual(state === 'modified' ? [...paths].sort() : []);
          if (state === 'intact') {
            // Fail after the last removal, so restoration includes every retired role.
            const lastRemoval = Math.max(...paths.map(path => prepared.mutations.findIndex(
              mutation => mutation.path === path && 'remove' in mutation)));
            expect(lastRemoval).toBeGreaterThanOrEqual(0);
            await expect(commitFileTransaction(root, prepared.mutations, { failAfterMutation: lastRemoval }))
              .rejects.toThrow(/injected transaction failure/);
            for (const path of paths) expect(readFileSync(join(root, path), 'utf8')).toBe(original);
            expect(readFileSync(join(root, INSTALL_RECEIPT_PATH), 'utf8')).toBe(receipt);
            expect(existsSync(join(root, replacement))).toBe(false);
            expect(readFileSync(join(root, neighbor), 'utf8')).toBe('project role\n');
          }
          await commitFileTransaction(root, prepared.mutations);
          for (const path of paths) {
            expect(existsSync(join(root, path))).toBe(state !== 'intact');
            if (state !== 'intact') expect(readFileSync(join(root, path), 'utf8')).toBe(content);
            expect(prepared.receipt.files.some(file => file.path === path)).toBe(false);
          }
          expect(readFileSync(join(root, replacement), 'utf8')).toBe(readFileSync(join(stage, replacement), 'utf8'));
          expect(prepared.receipt.files.some(file => file.path === replacement)).toBe(true);
          expect(readFileSync(join(root, neighbor), 'utf8')).toBe('project role\n');
        } finally {
          rmSync(root, { recursive: true, force: true });
          rmSync(stage, { recursive: true, force: true });
        }
      });
  });
});
