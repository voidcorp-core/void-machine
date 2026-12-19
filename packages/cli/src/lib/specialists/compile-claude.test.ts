import { EXPECTED_SPECIALIST_IDS } from './__fixtures__/catalog.js';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ARCHITECT_CONTRACT } from './__fixtures__/contract.js';
import { compileClaudeSpecialist } from './compile-claude.js';
import { loadSpecialists, parseSpecialistYaml } from './load.js';
import { compileCodexSpecialist } from './compile-codex.js';
import { parseSpecialistCompletion } from './schema.js';

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  '__fixtures__',
  '.claude',
  'agents',
  'solution-architect.md',
);
const CORE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'core', 'dist');

describe('compileClaudeSpecialist', () => {
  it('loads both UI specialists from the canonical core source', async () => {
    await expect(loadSpecialists(CORE_ROOT)).resolves.toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'core:experience-designer' }),
      expect.objectContaining({ id: 'core:visual-craft-director' }),
    ]));
  });

  it('preserves technical acronyms in generated role titles', async () => {
    const contracts = await loadSpecialists(CORE_ROOT);
    const byName = new Map(contracts.map((contract) => [contract.name, contract]));

    expect(compileClaudeSpecialist(byName.get('api-integration-engineer')!).content).toContain(
      '# API Integration Engineer',
    );
    expect(compileClaudeSpecialist(byName.get('observability-sre-engineer')!).content).toContain(
      '# Observability SRE Engineer',
    );
  });

  it('matches the native Claude golden file', () => {
    expect(compileClaudeSpecialist(ARCHITECT_CONTRACT).content).toBe(readFileSync(FIXTURE, 'utf8'));
  });

  // The allowlist is the isolation, and it already covers MCP. The official
  // subagent documentation says so of this exact shape: "This example uses
  // `tools` to allow only Read, Grep, Glob, and Bash. The subagent can't edit
  // files, write files, or use any MCP tools." A specialist listing three read
  // tools therefore reaches no server, including servers nobody enumerated.
  it('isolates by allowlist, and claims no limitation it does not have', () => {
    const compiled = compileClaudeSpecialist(ARCHITECT_CONTRACT);
    expect(compiled.content).toMatch(/^tools: Read, Grep, Glob$/m);
    expect(compiled.content).toMatch(/^disallowedTools: Write, Edit, NotebookEdit, Bash, Agent, WebFetch, WebSearch$/m);
    expect(compiled.content).toMatch(/^maxTurns: 2$/m);
    expect(compiled.safety).toEqual({
      readOnly: 'declared',
      isolation: 'fresh-context',
      teamMode: 'available',
      limitations: [],
    });
  });

  it('always emits a non-empty tools allowlist for every compiled specialist', () => {
    const compiled = compileClaudeSpecialist(ARCHITECT_CONTRACT);
    expect(compiled.content).toMatch(/^tools: [A-Za-z][A-Za-z, ]*$/m);
  });

  it('keeps marketplace-native agent files generated from the canonical YAML', async () => {
    for (const contract of await loadSpecialists(CORE_ROOT)) {
      const compiled = compileClaudeSpecialist(contract);
      expect(readFileSync(join(CORE_ROOT, 'agents', `${contract.name}.md`), 'utf8')).toBe(
        compiled.content,
      );
    }
  });
});

// Mechanical delivery/compatibility evidence; native judgment is reviewed separately.
describe('merged architecture contract delivery', () => {
  it('ships v3 through both runtimes without a second architecture role', async () => {
    const contracts = await loadSpecialists(CORE_ROOT);
    expect(contracts.map(item => item.id).sort()).toEqual(EXPECTED_SPECIALIST_IDS);
    expect(contracts.some(item => item.id === 'core:domain-architect')).toBe(false);
    const current = contracts.find(item => item.id === 'core:solution-architect')!;
    expect(current).toMatchObject({ version: 3, independence: 'fresh-context', writeAccess: 'none',
      stages: ['pre-implementation', 'post-implementation'],
      inputs: ['ticket', 'plan', 'diff', 'project-context'] });
    const claude = compileClaudeSpecialist(current);
    const codex = compileCodexSpecialist(current);
    expect(codex.instructions).toBe(claude.instructions);
    expect(claude.safety.readOnly).toBe('declared');
    expect(codex.safety.readOnly).toBe('declared');
    expect(readFileSync(join(CORE_ROOT, 'agents/solution-architect.md'), 'utf8')).toBe(claude.content);

    const previousPath = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__/solution-architect-v2.yaml');
    const previous = parseSpecialistYaml(readFileSync(previousPath, 'utf8'), previousPath);
    expect(previous.version).toBe(2);
    const completion = { schemaVersion: 1, specialistId: current.id, contractVersion: 2,
      completionId: 'architecture-historical-result', verdict: 'pass', findings: [],
      evidenceRequests: [], limitations: [] };
    expect(parseSpecialistCompletion(JSON.stringify(completion), previous, []).contractVersion).toBe(2);
    expect(() => parseSpecialistCompletion(JSON.stringify(completion), current, [])).toThrow(/version/i);
    expect(() => parseSpecialistCompletion(JSON.stringify({ ...completion, contractVersion: 3 }), previous, []))
      .toThrow(/version/i);
    expect(() => parseSpecialistCompletion(JSON.stringify({ ...completion,
      specialistId: 'core:domain-architect', contractVersion: 1 }), current, [])).toThrow(/wrong specialist/i);
  });
});


describe('merged migration contract delivery', () => {
  it('ships v2 read-only on both runtimes and keeps historical completions version-bound', async () => {
    const contracts = await loadSpecialists(CORE_ROOT);
    const current = contracts.find(item => item.id === 'core:data-migration-engineer')!;
    expect(current).toMatchObject({ version: 2, independence: 'fresh-context', writeAccess: 'none',
      stages: ['pre-implementation', 'post-implementation'],
      appliesWhen: { any: ['migration', 'profile-sql'] } });
    const claude = compileClaudeSpecialist(current);
    const codex = compileCodexSpecialist(current);
    expect(codex.instructions).toBe(claude.instructions);
    expect(claude.content).toMatch(/^tools: Read, Grep, Glob$/m);
    expect(codex.content).toMatch(/^sandbox_mode = "read-only"$/m);
    expect(readFileSync(join(CORE_ROOT, 'agents/data-migration-engineer.md'), 'utf8')).toBe(claude.content);

    const previousPath = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__/data-migration-engineer-v1.yaml');
    const previous = parseSpecialistYaml(readFileSync(previousPath, 'utf8'), previousPath);
    expect(previous.version).toBe(1);
    const completion = { schemaVersion: 1, specialistId: current.id, contractVersion: 1,
      completionId: 'migration-historical-result', verdict: 'pass', findings: [],
      evidenceRequests: [], limitations: [] };
    expect(parseSpecialistCompletion(JSON.stringify(completion), previous, []).contractVersion).toBe(1);
    expect(() => parseSpecialistCompletion(JSON.stringify(completion), current, [])).toThrow(/version/i);
    expect(() => parseSpecialistCompletion(JSON.stringify({ ...completion, contractVersion: 2 }), previous, []))
      .toThrow(/version/i);
  });
});


describe('merged silent-failure review delivery', () => {
  it('ships v2 on both runtimes while retaining the historical v1 completion boundary', async () => {
    const contracts = await loadSpecialists(CORE_ROOT);
    const current = contracts.find(item => item.id === 'core:independent-code-reviewer')!;
    expect(current).toMatchObject({ version: 2, independence: 'fresh-context', writeAccess: 'none',
      stages: ['post-implementation'], appliesWhen: { any: ['code-change', 'profile-base'] },
      inputs: ['ticket', 'acceptance-criteria', 'plan', 'diff', 'project-context', 'verification-evidence'] });
    const claude = compileClaudeSpecialist(current);
    const codex = compileCodexSpecialist(current);
    expect(codex.instructions).toBe(claude.instructions);
    expect(claude.content).toMatch(/^tools: Read, Grep, Glob$/m);
    expect(codex.content).toMatch(/^sandbox_mode = "read-only"$/m);
    expect(readFileSync(join(CORE_ROOT, 'agents/independent-code-reviewer.md'), 'utf8')).toBe(claude.content);

    const previousPath = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__/independent-code-reviewer-v1.yaml');
    const previous = parseSpecialistYaml(readFileSync(previousPath, 'utf8'), previousPath);
    expect(previous.version).toBe(1);
    const completion = { schemaVersion: 1, specialistId: current.id, contractVersion: 1,
      completionId: 'review-historical-result', verdict: 'pass', findings: [],
      evidenceRequests: [], limitations: [] };
    expect(parseSpecialistCompletion(JSON.stringify(completion), previous, []).contractVersion).toBe(1);
    expect(() => parseSpecialistCompletion(JSON.stringify(completion), current, [])).toThrow(/version/i);
    expect(() => parseSpecialistCompletion(JSON.stringify({ ...completion, contractVersion: 2 }), previous, []))
      .toThrow(/version/i);
  });
});


describe('PDF role retirement', () => {
  it('removes native discovery while preserving the exact frozen v1 result boundary', async () => {
    const contracts = await loadSpecialists(CORE_ROOT);
    expect(contracts.some(item => item.id === 'core:pdf-specialist')).toBe(false);
    expect(existsSync(join(CORE_ROOT, 'agents/pdf-specialist.md'))).toBe(false);
    const bundled = resolve(CORE_ROOT, '../../cli/dist/core-assets');
    expect((await loadSpecialists(bundled)).some(item => item.id === 'core:pdf-specialist')).toBe(false);
    expect(existsSync(join(bundled, 'agents/pdf-specialist.md'))).toBe(false);
    const path = join(dirname(fileURLToPath(import.meta.url)), '__fixtures__/pdf-specialist-v1.yaml');
    const frozen = parseSpecialistYaml(readFileSync(path, 'utf8'), path);
    const result = JSON.stringify({ schemaVersion: 1, specialistId: frozen.id, contractVersion: 1,
      completionId: 'historical-pdf-result', verdict: 'pass', findings: [],
      evidenceRequests: [], limitations: [] });
    expect(parseSpecialistCompletion(result, frozen, []).contractVersion).toBe(1);
    const reviewer = contracts.find(item => item.id === 'core:independent-code-reviewer')!;
    expect(() => parseSpecialistCompletion(result, reviewer, [])).toThrow(/wrong specialist/i);
  });
});
