import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';
import { amendmentFor, parseSpecialistCompletionValue, validatedReviewWriterBindingRequest, canonicalJsonHash, type MissionSpecialistPlan, type SpecialistCompletion, type SpecialistDispatchEnvelope } from '@voidcorp/mission-engine';
import { dispatchMissionSpecialists, planMission, recordLeadWriterCompletion,
  recoverStoppedMission, recordMissionClosure } from '../../commands/mission.js';
import { wireCodexAgents } from '../codex-agents.js';
import { resolveProjectRoots } from '../project-roots.js';
import { requestSpecialistEvidence, recordSpecialistEvidence } from './specialist-evidence.js';
import { recordReviewWriterBindingLifecycle } from './review-writer-binding.js';
import { recordSpecialistLifecycle } from './specialist-lifecycle.js';
import { appendMissionEvent, createMission, inspectMission, missionControllerRoutingHash, writeMissionControllerPlan } from './store.js';
import { verifyMissionCommand } from './verify.js';

const CORE = fileURLToPath(new URL('../../../../core/dist/', import.meta.url));
const ID = 'mis_review_recovery_cli_12345678';
const REVIEWER = 'core:independent-code-reviewer';

async function stoppedReview(bounded: boolean, inputRecipe?: 'project-v1', targeted = false, writerBinding = false, missingEvidence = false, closed = true, delayedNegative = false) {
  const root = await mkdtemp(join(tmpdir(), 'void-review-recovery-cli-'));
  vi.stubEnv('CODEX_SESSION_ID', 'fixture-native-review-recovery');
  const git = (args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8',
    env: { ...process.env, GIT_AUTHOR_DATE: '2026-10-23T00:00:00Z',
      GIT_COMMITTER_DATE: '2026-10-23T00:00:00Z' } }).trim();
  const commit = () => git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
    'commit', '--quiet', '-m', 'test: commit review subject']);
  git(['init', '--quiet']);
  await wireCodexAgents(root, CORE);
  await writeFile(join(root, '.gitignore'), '.void/\n');
  await writeFile(join(root, 'package.json'), '{"name":"review-recovery-fixture","private":true}\n');
  await writeFile(join(root, 'runtime.ts'), 'export const ready = false;\n');
  const body = '# Implement readiness\n\nMake runtime.ts report ready.\n';
  await writeFile(join(root, 'ticket.md'), body);
  git(['add', '.']);
  commit();
  const baseCommit = git(['rev-parse', 'HEAD']);
  const live = await planMission(root, 'ticket.md', undefined, inputRecipe);
  const plan: MissionSpecialistPlan = { planHash: live.planHash, context: live.context,
    specialists: live.specialists.map(value => ({ specialistId: value.specialistId,
      contractVersion: value.contractVersion, inputHash: value.proof.inputHash,
      state: value.state, stages: value.stages })) };
  const ticket = { path: 'ticket.md', contentHash: canonicalBody(body) };
  await createMission(root, { missionId: ID, title: 'Review recovery CLI', mode: 'team',
    teamController: { planHash: plan.planHash, routingHash: missionControllerRoutingHash(plan, ticket, baseCommit, inputRecipe),
      leadWriterId: 'writer:primary', runtime: 'codex', runtimeAttested: true,
      ...(bounded ? { reviewPolicy: 'bounded-corrections-v1' as const } : {}) } });
  await writeMissionControllerPlan(root, ID, plan, ticket, baseCommit, inputRecipe);
  const roots = resolveProjectRoots(root);
  const dispatch = () => dispatchMissionSpecialists(roots, { kind: 'dispatch', missionId: ID, json: true });
  let correctionProofIds: readonly string[] = [];
  async function complete(envelope: SpecialistDispatchEnvelope, contextId: string) {
    await recordSpecialistLifecycle(root, ID, { status: 'started', envelope, contextId });
    const completion = { schemaVersion: 1, specialistId: envelope.specialistId,
        contractVersion: envelope.contractVersion, completionId: `completion_${contextId}_${envelope.reviewRound}`,
        verdict: writerBinding || missingEvidence ? 'degraded' : (targeted || delayedNegative) && envelope.reviewScope?.kind === 'general' ? 'changes-requested' : 'pass',
        findings: (targeted || writerBinding || missingEvidence || delayedNegative) && envelope.reviewScope?.kind === 'general' ? [{ id: 'readiness-unverified',
          severity: 'high' as const, classification: 'blocking' as const, basis: 'initial-scope-defect' as const,
          criterion: 'The readiness tag is verified', consequence: 'Unverified readiness is rendered',
          resolutionCondition: 'The command checks the verified tag', summary: 'Readiness lacks verification',
          evidence: [{ path: 'runtime.ts', line: 1, detail: 'Ready is only a boolean' }],
          recommendation: 'Return the verified tag' }].flatMap(finding => missingEvidence ? [finding,
          { ...finding, id: 'status-unverified', summary: 'Status lacks verification',
            evidence: [{ path: 'runtime.ts', line: 1, detail: 'Status lacks a verified tag' }] }] : [finding]) : [], evidenceRequests: missingEvidence ? ['General CI and deployment proof remain due.'] : [], limitations: writerBinding ? ['Retained original degraded review'] : missingEvidence ? ['General proofs are missing; source review is complete.'] : [],
        ...(envelope.reviewSubject === undefined ? {} : { review: { ...envelope.reviewSubject,
          reviewerId: 'reviewer:independent', writerId: targeted || missingEvidence || delayedNegative ? 'writer:primary' : '/root/original_writer', readOnly: true,
          scope: envelope.reviewScope ?? { kind: 'general' as const }, proofIds: correctionProofIds,
          resolutions: envelope.reviewScope?.kind === 'targeted' ? [{ findingId: 'readiness-unverified',
            status: 'resolved' as const, proofIds: correctionProofIds }] : [],
          provenance: { kind: 'native-context' as const, contextId } } }) } satisfies SpecialistCompletion;
    if (!targeted && !missingEvidence && !delayedNegative && envelope.reviewSubject !== undefined) {
      // Replay a legacy malformed receipt; current ingestion must continue rejecting it.
      await appendMissionEvent(root, ID, { source: `runtime:${envelope.runtime}`,
        kind: 'specialist.completed', subject: envelope.specialistId, correlationId: ID,
        payload: { stage: envelope.stage, reviewRound: envelope.reviewRound,
          inputHash: envelope.inputHash, contractVersion: envelope.contractVersion, contextId,
          reviewSubject: { ...envelope.reviewSubject },
          ...(envelope.reviewScope === undefined ? {} : { reviewScope: { ...envelope.reviewScope } }),
          completion } });
    } else {
      await recordSpecialistLifecycle(root, ID, { status: 'completed', envelope, contextId, completion });
    }
  }
  expect((await dispatch()).action.kind).toBe('run-lead-writer');
  await writeFile(join(root, 'runtime.ts'), 'export const ready = true;\n');
  git(['add', 'runtime.ts']);
  commit();
  let reviewedCommit = git(['rev-parse', 'HEAD']);
  await recordLeadWriterCompletion(root, { kind: 'writer-event', missionId: ID, json: true });
  const review = await dispatch();
  expect(review.action).toMatchObject({ kind: 'invoke-specialists', stage: 'post-implementation' });
  if (delayedNegative) {
    await writeFile(join(root, 'runtime.ts'), "export const ready = 'verified';\n");
    git(['add', 'runtime.ts']);
    commit();
  }
  for (const [index, envelope] of review.envelopes.entries()) await complete(envelope, `review_${index}`);
  if (targeted) {
    expect((await dispatch()).action.kind).toBe('run-correction');
    await writeFile(join(root, 'runtime.ts'), "export const ready = 'verified';\n");
    git(['add', 'runtime.ts']);
    commit();
    reviewedCommit = git(['rev-parse', 'HEAD']);
    const proof = await verifyMissionCommand({ roots, missionId: ID, shell: false, echo: false,
      command: [process.execPath, '-e', "require('node:assert/strict').match(require('node:fs').readFileSync('runtime.ts','utf8'), /verified/)"] });
    expect(proof.exitCode).toBe(0);
    correctionProofIds = [proof.evidenceId];
    await recordLeadWriterCompletion(root, { kind: 'writer-event', missionId: ID, json: true });
    const correction = await dispatch();
    expect(correction.action).toMatchObject({ kind: 'invoke-specialists', reviewScope: { kind: 'targeted' } });
    for (const [index, envelope] of correction.envelopes.entries()) await complete(envelope, `review_${index}`);
  }
  // Historical fixture: the released controller closed after this admitted review.
  if (closed) await recordMissionClosure(root, ID, 'controller-stop', 'void-harness:mission.dispatch');
  const events = (await inspectMission(root, ID, { dependencies: {} })).stream.events;
  const original = events.find(event => event.kind === 'specialist.completed' && event.subject === REVIEWER);
  if (!original || typeof original.payload !== 'object' || original.payload === null
    || !('completion' in original.payload) || !('contextId' in original.payload)) {
    throw new Error('Independent CLI review required');
  }
  const completion = original.payload['completion'];
  const contextId = original.payload['contextId'];
  const path = '.void/machine/review-bindings.json';
  const artifact = JSON.stringify({ bindings: [{ completionEventId: original.eventId,
    completionHash: canonicalJsonHash(completion), review: { taskId: ID, baseCommit, reviewedCommit,
      acceptanceCriteriaHash: ticket.contentHash, reviewerId: 'reviewer:independent', writerId: 'writer:primary',
      readOnly: true, scope: { kind: 'general' }, proofIds: [], resolutions: [],
      provenance: { kind: 'native-context', contextId } } }] });
  await writeFile(join(root, path), artifact);
  const closure = events.at(-1);
  if (!closure) throw new Error('Stopped episode required');
  const request = { schemaVersion: 1 as const, closureEventId: closure.eventId,
    expectedJournalHash: canonicalJsonHash(events), disposition: { kind: 'review-provenance' as const,
      completionEventIds: [original.eventId], resolutionArtifact: { path, sha256: canonicalBody(artifact) } } };
  const targetedRequest = { schemaVersion: 1 as const, closureEventId: closure.eventId,
    expectedJournalHash: canonicalJsonHash(events), disposition: { kind: 'controller-defect' as const, defect: 'targeted-review-context' as const } };
  return { root, roots, dispatch, request, targetedRequest, events, reviewedCommit, git };
}

function canonicalBody(body: string) {
  return `sha256:${createHash('sha256').update(body).digest('hex')}`;
}

it.each([false, true, 'project-v1'] as const)('preserves the CLI review subject through provenance recovery (policy: %s)', async policy => {
  try {
    const fixture = await stoppedReview(policy !== false, policy === 'project-v1' ? policy : undefined);
    const log = join(fixture.root, '.void/machine/runs', ID, 'events.jsonl');
    const before = await readFile(log, 'utf8');
    expect(await recoverStoppedMission(fixture.roots, ID, fixture.request)).toMatchObject({ recorded: true });
    expect((await readFile(log, 'utf8')).startsWith(before)).toBe(true);
    const recovered = (await inspectMission(fixture.root, ID, { dependencies: {} })).stream.events;
    expect(recovered.at(-1)?.payload).toMatchObject({ consumedRounds: 1, consumedCorrectionBatches: 0,
      preservedCompletionEventIds: expect.arrayContaining(fixture.request.disposition.completionEventIds) });
    const next = await fixture.dispatch();
    expect(next.action.kind).toBe('run-verification');
    expect(next.envelopes).toEqual([]);
    expect(fixture.git(['rev-parse', 'HEAD'])).toBe(fixture.reviewedCommit);
    expect(await recoverStoppedMission(fixture.roots, ID, fixture.request)).toMatchObject({ recorded: false });
    const proof = await verifyMissionCommand({ roots: fixture.roots, missionId: ID, shell: false, echo: false,
      command: [process.execPath, '-e', "const fs=require('node:fs');require('node:assert/strict').equal(fs.readFileSync('runtime.ts','utf8'),'export const ready = true;\\n');"] });
    expect(proof.exitCode).toBe(0);
    expect((await fixture.dispatch()).action.kind).toBe('complete');
  } finally { vi.unstubAllEnvs(); }
});

it.each(['commit', 'base', 'writer', 'context', 'result', 'journal'] as const)(
  'refuses a mismatched %s without appending recovery evidence', async mismatch => {
    try {
      const fixture = await stoppedReview(true);
      const log = join(fixture.root, '.void/machine/runs', ID, 'events.jsonl');
      const before = await readFile(log, 'utf8');
      const path = join(fixture.root, fixture.request.disposition.resolutionArtifact.path);
      const artifact = JSON.parse(await readFile(path, 'utf8'));
      const binding = artifact.bindings[0];
      if (mismatch === 'commit') binding.review.reviewedCommit = 'b'.repeat(40);
      if (mismatch === 'base') binding.review.baseCommit = 'b'.repeat(40);
      if (mismatch === 'writer') binding.review.reviewerId = 'writer:primary';
      if (mismatch === 'context') binding.review.provenance.contextId = 'reused_or_missing_context';
      if (mismatch === 'result') binding.completionHash = `sha256:${'b'.repeat(64)}`;
      const body = JSON.stringify(artifact);
      await writeFile(path, body);
      const request = { ...fixture.request,
        expectedJournalHash: mismatch === 'journal' ? `sha256:${'b'.repeat(64)}` : fixture.request.expectedJournalHash,
        disposition: { ...fixture.request.disposition,
          resolutionArtifact: { ...fixture.request.disposition.resolutionArtifact, sha256: canonicalBody(body) } } };
      await expect(recoverStoppedMission(fixture.roots, ID, request)).rejects.toThrow(/MISSION_RECOVERY_/);
      expect(await readFile(log, 'utf8')).toBe(before);
    } finally { vi.unstubAllEnvs(); }
  });

it('refuses changed routing after provenance recovery even when the committed subject is unchanged', async () => {
  try {
    const fixture = await stoppedReview(false);
    expect(await recoverStoppedMission(fixture.roots, ID, fixture.request)).toMatchObject({ recorded: true });
    await mkdir(join(fixture.root, '.void/policies'), { recursive: true });
    await writeFile(join(fixture.root, '.void/policies/review.yaml'),
      'schemaVersion: 1\nid: project:review\nversion: 1\nlayer: project\nrules:\n'
      + '  - id: project:security\n    pass: security\n    strength: blocking\n    baseline: false\n');
    expect(fixture.git(['rev-parse', 'HEAD'])).toBe(fixture.reviewedCommit);
    const next = await fixture.dispatch();
    expect(next.action.kind).not.toBe('run-verification');
    expect(next.action.kind).not.toBe('complete');
  } finally { vi.unstubAllEnvs(); }
});

it.each([undefined, 'project-v1'] as const)('uses its durable recipe after a CLI runtime change (%s)', async recipe => {
  const version = Object.getOwnPropertyDescriptor(process.versions, 'node');
  if (!version) throw new Error('Node runtime version descriptor required');
  try {
    Object.defineProperty(process.versions, 'node', { ...version, value: '24.15.0' });
    const fixture = await stoppedReview(true, recipe);
    Object.defineProperty(process.versions, 'node', { ...version, value: '26.8.2' });
    if (recipe === undefined) {
      await expect(recoverStoppedMission(fixture.roots, ID, fixture.request))
        .rejects.toThrow('invalid-review-provenance');
    } else {
      expect(await recoverStoppedMission(fixture.roots, ID, fixture.request)).toMatchObject({ recorded: true });
      expect((await fixture.dispatch()).action.kind).toBe('run-verification');
    }
  } finally {
    Object.defineProperty(process.versions, 'node', version);
    vi.unstubAllEnvs();
  }
});

it('observes the committed CLI subject and recovers a synthetic retained-reviewer correction', async () => {
  try {
    const fixture = await stoppedReview(true, 'project-v1', true);
    const log = join(fixture.root, '.void/machine/runs', ID, 'events.jsonl');
    const before = await readFile(log, 'utf8');
    expect(await recoverStoppedMission(fixture.roots, ID, fixture.targetedRequest)).toMatchObject({ recorded: true });
    const after = await readFile(log, 'utf8');
    expect(after.startsWith(before)).toBe(true);
    const next = await fixture.dispatch();
    expect(next.action.kind).toBe('complete');
    expect(next.envelopes).toEqual([]);
    expect(fixture.git(['rev-parse', 'HEAD'])).toBe(fixture.reviewedCommit);
    const events = (await inspectMission(fixture.root, ID, { dependencies: {} })).stream.events;
    expect(events.filter(event => event.kind === 'specialist.requested')).toHaveLength(2);
    expect(events.find(event => event.kind === 'mission.recovered')?.payload).toMatchObject({
      consumedCorrectionBatches: 1, remainingCorrectionBatches: 1, consumedRounds: 2, nextAction: 'verification',
      invalidatedCompletionEventIds: [], inadmissibleCompletionEventIds: [] });
  } finally { vi.unstubAllEnvs(); }
});

it.each(['wrong worktree', 'changed commit', 'dirty subject', 'changed journal'] as const)(
  'refuses targeted-context recovery with %s without appending an event', async mismatch => {
    try {
      const fixture = await stoppedReview(true, 'project-v1', true);
      const log = join(fixture.root, '.void/machine/runs', ID, 'events.jsonl');
      const before = await readFile(log, 'utf8');
      let roots = fixture.roots;
      if (mismatch === 'wrong worktree') {
        const unrelated = await stoppedReview(true, 'project-v1', true);
        expect(unrelated.reviewedCommit).toBe(fixture.reviewedCommit);
        unrelated.git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
          'commit', '--allow-empty', '--quiet', '-m', 'test: distinct unrelated checkout']);
        expect(unrelated.git(['rev-parse', 'HEAD'])).not.toBe(fixture.reviewedCommit);
        expect(unrelated.git(['status', '--porcelain'])).toBe('');
        roots = { ...roots, workRoot: unrelated.root };
      }
      if (mismatch === 'changed commit' || mismatch === 'dirty subject') {
        await writeFile(join(fixture.root, 'runtime.ts'), 'export const ready = false;\n');
        if (mismatch === 'changed commit') {
          fixture.git(['add', 'runtime.ts']);
          fixture.git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
            'commit', '--quiet', '-m', 'test: change reviewed subject']);
        }
      }
      const request = mismatch === 'changed journal'
        ? { ...fixture.targetedRequest, expectedJournalHash: `sha256:${'e'.repeat(64)}` }
        : fixture.targetedRequest;
      await expect(recoverStoppedMission(roots, ID, request)).rejects.toThrow();
      expect(await readFile(log, 'utf8')).toBe(before);
    } finally { vi.unstubAllEnvs(); }
  });


it('accepts an isolated equivalent checkout of the exact same reviewed commit', async () => {
  try {
    const fixture = await stoppedReview(true, 'project-v1', true);
    const equivalent = await stoppedReview(true, 'project-v1', true);
    expect(equivalent.reviewedCommit).toBe(fixture.reviewedCommit);
    const log = join(fixture.root, '.void/machine/runs', ID, 'events.jsonl');
    const before = await readFile(log, 'utf8');
    expect(await recoverStoppedMission({ ...fixture.roots, workRoot: equivalent.root }, ID,
      fixture.targetedRequest)).toMatchObject({ recorded: true });
    expect((await readFile(log, 'utf8')).startsWith(before)).toBe(true);
  } finally { vi.unstubAllEnvs(); }
});

it.each(['current', 'historical', 'closed'] as const)('admits retained mixed-proof correction through the final verdict (%s)', async scenario => {
  const historical = scenario !== 'current';
  try {
    const fixture = await stoppedReview(true, 'project-v1', false, true);
    const read = async () => (await inspectMission(fixture.root, ID, { dependencies: {} })).stream.events;
    const original = fixture.events.find(item => item.kind === 'specialist.completed' && item.subject === REVIEWER)!;
    const stored = original.payload;
    if (!stored || typeof stored !== 'object' || !('completion' in stored)
      || !('contextId' in stored) || typeof stored.contextId !== 'string') throw Error('Expected historical completion');
    const parsed = parseSpecialistCompletionValue(stored.completion);
    if (!parsed) throw Error('Expected valid historical completion');
    const payload = { completion: parsed, contextId: stored.contextId };
    await writeFile(join(fixture.root, 'runtime.ts'), "export const ready = 'verified';\n");
    fixture.git(['add', 'runtime.ts']);
    fixture.git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--quiet', '-m', 'test: correct readiness']);
    const requested = await recordReviewWriterBindingLifecycle(fixture.root, ID, 'amendment-requested', {
      closureEventId: fixture.events.at(-1)!.eventId, expectedJournalHash: canonicalJsonHash(fixture.events),
      completionEventId: original.eventId, completionHash: canonicalJsonHash(payload.completion) });
    const request = validatedReviewWriterBindingRequest(await read(), requested.eventId)!;
    const started = await recordReviewWriterBindingLifecycle(fixture.root, ID, 'amendment-started', {
      requestEventId: requested.eventId, contextId: payload.contextId });
    const body = JSON.stringify({ requestEventId: requested.eventId, invocationEventId: started.eventId,
      amendment: amendmentFor(request.envelope) });
    await writeFile(join(fixture.root, '.void/machine/returned.json'), body);
    const response = await recordReviewWriterBindingLifecycle(fixture.root, ID, 'amendment-completed', {
      requestEventId: requested.eventId, contextId: payload.contextId,
      responseArtifact: { path: '.void/machine/returned.json', sha256: canonicalBody(body) } });
    expect(await recoverStoppedMission(fixture.roots, ID, { schemaVersion: 1,
      closureEventId: fixture.events.at(-1)!.eventId, expectedJournalHash: canonicalJsonHash(await read()),
      disposition: { kind: 'review-writer-binding', responseEventId: response.eventId } })).toMatchObject({ recorded: true });
    if (historical) {
      // Seed the old controller's defective request as history; never rewrite an existing event.
      const start = fixture.events[0]!.payload as { planHash: string };
      await appendMissionEvent(fixture.root, ID, { source: 'void-harness:mission.dispatch', kind: 'lead-writer.requested',
        subject: 'writer:primary', correlationId: ID, payload: { actionKind: 'run-correction',
          planHash: start.planHash, writerId: 'writer:primary', implementationRound: 2, findingIds: [] } });
    }
    const correction = historical ? undefined : await fixture.dispatch();
    if (correction) expect(correction.action.kind).toBe('run-correction');
    const proof = await verifyMissionCommand({ roots: fixture.roots, missionId: ID, shell: false, echo: false,
      command: [process.execPath, '-e', "require('node:assert/strict').match(require('node:fs').readFileSync('runtime.ts','utf8'), /verified/)"] });
    expect(proof.exitCode).toBe(0);
    const acceptanceProof = await verifyMissionCommand({ roots: fixture.roots, missionId: ID, shell: false, echo: false,
      command: [process.execPath, '-e', "require('node:assert/strict').match(require('node:fs').readFileSync('ticket.md','utf8'), /readiness/)"] });
    expect(acceptanceProof.exitCode).toBe(0);
    await recordLeadWriterCompletion(fixture.root, { kind: 'writer-event', missionId: ID, json: true });
    const target = await fixture.dispatch();
    expect(target.action).toMatchObject({ kind: 'invoke-specialists', reviewScope: { kind: 'targeted' } });
    const retainedPrefix = await read();
    await recordSpecialistLifecycle(fixture.root, ID, { status: 'started', envelope: target.envelopes[0]!, contextId: payload.contextId });
    const envelope = target.envelopes[0]!;
    const resolutionProofIds = ['runtime.ts:1', 'ticket.md:1', proof.evidenceId, acceptanceProof.evidenceId];
    const completion: SpecialistCompletion = { ...payload.completion, completionId: 'completion_retained_targeted',
      verdict: 'pass', findings: [], limitations: [], review: { ...payload.completion.review!, ...envelope.reviewSubject!,
        writerId: 'writer:primary', scope: envelope.reviewScope!, proofIds: resolutionProofIds,
        resolutions: [{ findingId: 'readiness-unverified', status: 'resolved', proofIds: resolutionProofIds }] } };
    const completed = { status: 'completed' as const, envelope, contextId: payload.contextId, completion };
    await recordSpecialistLifecycle(fixture.root, ID, completed);
    const after = await read();
    await recordSpecialistLifecycle(fixture.root, ID, completed);
    expect(await read()).toEqual(after);
    if (scenario === 'closed') {
      // Historical fixture: the old reducer closed after admitting this actual targeted PASS.
      await recordMissionClosure(fixture.root, ID, 'controller-stop', 'void-harness:mission.dispatch');
      const stopped = await read();
      const recovery = { schemaVersion: 1 as const, closureEventId: stopped.at(-1)!.eventId,
        expectedJournalHash: canonicalJsonHash(stopped),
        disposition: { kind: 'controller-defect' as const, defect: 'targeted-review-context' as const } };
      expect(await recoverStoppedMission(fixture.roots, ID, recovery)).toMatchObject({ recorded: true });
      const recovered = await read();
      expect(recovered.slice(0, stopped.length)).toEqual(stopped);
      expect(recovered.at(-1)?.payload).toMatchObject({ consumedCorrectionBatches: 1, consumedRounds: 2,
        invalidatedCompletionEventIds: [], inadmissibleCompletionEventIds: [] });
      expect(await recoverStoppedMission(fixture.roots, ID, recovery)).toMatchObject({ recorded: false });
      expect(await read()).toEqual(recovered);
    }
    const final = await fixture.dispatch();
    expect(final.action.kind).toBe('complete');
    expect(final.phase).toBe('verified');
    if (correction) expect(correction.action).toMatchObject({ findingIds: [expect.stringMatching(/^fnd_/)] });
    expect((await read()).slice(0, retainedPrefix.length)).toEqual(retainedPrefix);
    expect((await read()).filter(item => item.kind === 'lead-writer.requested')).toHaveLength(2);
    expect((await read()).filter(item => item.kind === 'specialist.completed')).toHaveLength(2);
    expect((await read()).slice(0, fixture.events.length)).toEqual(fixture.events);
  } finally { vi.unstubAllEnvs(); }
});


it('recovers an admitted degraded review into a real correction while its missing proofs remain due', async () => {
  try {
    const fixture = await stoppedReview(true, 'project-v1', false, false, true);
    const log = join(fixture.root, '.void/machine/runs', ID, 'events.jsonl');
    const before = await readFile(log, 'utf8');
    const original = fixture.events.find(item => item.kind === 'specialist.completed' && item.subject === REVIEWER);
    const closure = fixture.events.at(-1);
    if (!original || !closure) throw Error('Expected completed review and historical closure');
    const path = '.void/machine/reviewer-clarification.json';
    const body = JSON.stringify({ completionEventId: original.eventId,
      clarification: 'The source review is complete. Correct the findings and supply the missing proofs. No PASS.' });
    await writeFile(join(fixture.root, path), body);
    const request = { schemaVersion: 1 as const, closureEventId: closure.eventId,
      expectedJournalHash: canonicalJsonHash(fixture.events), disposition: { kind: 'review-blocker' as const,
        completionEventIds: [original.eventId], resolutionArtifact: { path, sha256: canonicalBody(body) } } };
    expect(await recoverStoppedMission(fixture.roots, ID, request)).toMatchObject({ recorded: true });
    const correction = await fixture.dispatch();
    expect(correction.action, JSON.stringify(correction)).toMatchObject({ kind: 'run-correction',
      writerId: 'writer:primary', findingIds: [expect.stringMatching(/^fnd_/), expect.stringMatching(/^fnd_/)] });
    expect(correction.phase).toBe('correction');
    expect((await readFile(log, 'utf8')).startsWith(before)).toBe(true);
    const events = (await inspectMission(fixture.root, ID, { dependencies: {} })).stream.events;
    expect(events.find(item => item.kind === 'mission.recovered')?.payload).toMatchObject({ consumedRounds: 1,
      invalidatedCompletionEventIds: [], preservedCompletionEventIds: [original.eventId] });
    expect(events.filter(item => item.kind === 'specialist.requested')).toHaveLength(1);
    expect(events.filter(item => item.kind === 'lead-writer.completed')).toHaveLength(1);
    const stored = original.payload;
    if (!stored || typeof stored !== 'object' || !('completion' in stored)
      || !('contextId' in stored) || typeof stored.contextId !== 'string') throw Error('Expected original review');
    const completion = parseSpecialistCompletionValue(stored.completion);
    const requestText = completion?.evidenceRequests[0];
    if (!completion?.review || !requestText) throw Error('Expected review receipt and proof request');
    const classification = await requestSpecialistEvidence(fixture.roots, ID, { operation: 'classification',
      completionEventId: original.eventId, contextId: 'context_original_author_proof_timing' });
    const response = { requestEventId: classification.eventId, contextId: 'context_original_author_proof_timing' };
    await recordSpecialistEvidence(fixture.roots, ID, 'started', response);
    await recordSpecialistEvidence(fixture.roots, ID, 'completed', { ...response, items: [{
      requestIndex: 0, requestText,
      requestTextHash: canonicalJsonHash(requestText), due: 'completion',
      reason: 'The source defects can be corrected before general acceptance proofs are available.' }] });
    await writeFile(join(fixture.root, 'runtime.ts'), "export const ready = 'verified';\n");
    fixture.git(['add', 'runtime.ts']);
    fixture.git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid',
      'commit', '--quiet', '-m', 'test: correct verified readiness']);
    const proof = await verifyMissionCommand({ roots: fixture.roots, missionId: ID, shell: false, echo: false,
      command: [process.execPath, '-e', "require('node:assert/strict').match(require('node:fs').readFileSync('runtime.ts','utf8'), /verified/)"] });
    expect(proof.exitCode).toBe(0);
    await recordLeadWriterCompletion(fixture.root, { kind: 'writer-event', missionId: ID, json: true });
    const target = await fixture.dispatch();
    expect(target.action).toMatchObject({ kind: 'invoke-specialists', reviewRound: 2,
      reviewScope: { kind: 'targeted', findingIds: ['readiness-unverified', 'status-unverified'] } });
    const envelope = target.envelopes[0];
    if (!envelope?.reviewSubject || !envelope.reviewScope) throw Error('Expected targeted review envelope');
    await recordSpecialistLifecycle(fixture.root, ID, { status: 'started', envelope, contextId: stored.contextId });
    await recordSpecialistLifecycle(fixture.root, ID, { status: 'completed', envelope, contextId: stored.contextId,
      completion: { ...completion, completionId: 'completion_targeted_verified', verdict: 'pass', findings: [],
        evidenceRequests: [], limitations: [], review: { ...completion.review, ...envelope.reviewSubject,
          scope: envelope.reviewScope, proofIds: [proof.evidenceId],
          resolutions: completion.findings.map(finding => ({ findingId: finding.id,
            status: 'resolved', proofIds: [proof.evidenceId] })) } } });
    const waiting = await fixture.dispatch();
    expect(waiting.action.kind).toBe('await-evidence');
    const retained = (await inspectMission(fixture.root, ID, { dependencies: {} })).stream.events;
    expect(retained.filter(item => item.kind === 'specialist.completed')).toHaveLength(2);
    expect(retained.filter(item => item.kind === 'lead-writer.completed')).toHaveLength(2);
    expect(retained.slice(0, fixture.events.length)).toEqual(fixture.events);
    expect(await readFile(join(fixture.root, path), 'utf8')).toBe(body);

  } finally { vi.unstubAllEnvs(); }
});


it('dispatches correction directly from an admitted degraded review without closing the mission', async () => {
  try {
    const fixture = await stoppedReview(true, 'project-v1', false, false, true, false);
    const decision = await fixture.dispatch();
    expect(decision.action).toMatchObject({ kind: 'run-correction', writerId: 'writer:primary' });
    const events = (await inspectMission(fixture.root, ID, { dependencies: {} })).stream.events;
    expect(events.some(event => event.kind === 'mission.closed')).toBe(false);
    expect(events.filter(event => event.kind === 'specialist.requested')).toHaveLength(1);
  } finally { vi.unstubAllEnvs(); }
});


it.each(['current', 'historical-reclosure'] as const)('retains a negative review across a changed candidate without accepting stale evidence (%s)', async scenario => {
  try {
    const fixture = await stoppedReview(true, 'project-v1', false, false, false,
      scenario === 'historical-reclosure', true);
    const read = async () => (await inspectMission(fixture.root, ID, { dependencies: {} })).stream.events;
    const original = fixture.events.find(item => item.kind === 'specialist.completed' && item.subject === REVIEWER);
    if (!original) throw Error('Expected original independent completion');
    const payload = original.payload;
    if (!payload || typeof payload !== 'object' || !('completion' in payload)
      || !('contextId' in payload) || typeof payload.contextId !== 'string') throw Error('Expected completion payload');
    const parsed = parseSpecialistCompletionValue(payload.completion);
    if (!parsed?.review) throw Error('Expected bound receipt');
    const stored = { completion: parsed, contextId: payload.contextId };
    const originalReceipt = parsed.review;
    const candidate = fixture.git(['rev-parse', 'HEAD']);
    expect(candidate).not.toBe(stored.completion.review?.reviewedCommit);
    if (scenario === 'historical-reclosure') {
      const artifact = { path: '.void/machine/approved-correction.md', sha256: canonicalBody('Correct the verified readiness tag.\n') };
      await writeFile(join(fixture.root, artifact.path), 'Correct the verified readiness tag.\n');
      const recover = async () => {
        const events = await read();
        const closure = events.at(-1);
        if (!closure) throw Error('Expected closure');
        return recoverStoppedMission(fixture.roots, ID, { schemaVersion: 1,
          closureEventId: closure.eventId, expectedJournalHash: canonicalJsonHash(events),
          disposition: { kind: 'review-blocker', completionEventIds: [original.eventId], resolutionArtifact: artifact } });
      };
      expect(await recover()).toMatchObject({ recorded: true });
      // Released controller immediately reclosed this admission on the old receipt's HEAD.
      await recordMissionClosure(fixture.root, ID, 'controller-stop', 'void-harness:mission.dispatch');
      expect(await recover()).toMatchObject({ recorded: true });
    }
    const prefix = await read();
    expect((await fixture.dispatch()).action).toMatchObject({ kind: 'run-correction',
      writerId: 'writer:primary', findingIds: [expect.stringMatching(/^fnd_/)] });
    const proof = await verifyMissionCommand({ roots: fixture.roots, missionId: ID, shell: false, echo: false,
      command: [process.execPath, '-e', "require('node:assert/strict').match(require('node:fs').readFileSync('runtime.ts','utf8'), /verified/)"] });
    expect(proof.exitCode).toBe(0);
    await recordLeadWriterCompletion(fixture.root, { kind: 'writer-event', missionId: ID, json: true });
    const target = await fixture.dispatch();
    expect(target.action).toMatchObject({ kind: 'invoke-specialists', reviewScope: { kind: 'targeted',
      findingIds: ['readiness-unverified'], affectedPaths: ['runtime.ts'] } });
    const envelope = target.envelopes[0];
    if (!envelope?.reviewSubject || !envelope.reviewScope) throw Error('Expected targeted review envelope');
    expect(envelope.reviewSubject?.reviewedCommit).toBe(candidate);
    await recordSpecialistLifecycle(fixture.root, ID, { status: 'started', envelope, contextId: stored.contextId });
    const completion: SpecialistCompletion = { ...stored.completion, completionId: 'completion_changed_candidate',
      verdict: 'pass', findings: [], limitations: [], review: { ...originalReceipt, ...envelope.reviewSubject,
        scope: envelope.reviewScope, proofIds: [proof.evidenceId],
        resolutions: [{ findingId: 'readiness-unverified', status: 'resolved', proofIds: [proof.evidenceId] }] } };
    await recordSpecialistLifecycle(fixture.root, ID, { status: 'completed', envelope, contextId: stored.contextId, completion });
    expect((await fixture.dispatch()).action.kind).toBe('complete');
    const final = await read();
    expect(final.slice(0, prefix.length)).toEqual(prefix);
    expect(final.filter(item => item.kind === 'lead-writer.requested')).toHaveLength(2);
    expect(final.filter(item => item.kind === 'specialist.completed')).toHaveLength(2);
  } finally { vi.unstubAllEnvs(); }
});


it.each(['action-between', 'third-recovery'] as const)('does not replay the historical reclosure exception after %s', async invalid => {
  try {
    const fixture = await stoppedReview(true, 'project-v1', false, false, false, true, true);
    const read = async () => (await inspectMission(fixture.root, ID, { dependencies: {} })).stream.events;
    const original = fixture.events.find(item => item.kind === 'specialist.completed' && item.subject === REVIEWER);
    if (!original) throw Error('Expected original independent completion');
    const artifact = { path: '.void/machine/approved-correction.md', sha256: canonicalBody('Correct readiness.') };
    await writeFile(join(fixture.root, artifact.path), 'Correct readiness.');
    const recover = async () => {
      const events = await read();
      const closure = events.at(-1);
      if (!closure) throw Error('Expected closure');
      return recoverStoppedMission(fixture.roots, ID, { schemaVersion: 1,
        closureEventId: closure.eventId, expectedJournalHash: canonicalJsonHash(events),
        disposition: { kind: 'review-blocker', completionEventIds: [original.eventId], resolutionArtifact: artifact } });
    };
    await recover();
    if (invalid === 'action-between') await fixture.dispatch();
    await recordMissionClosure(fixture.root, ID, 'controller-stop', 'void-harness:mission.dispatch');
    if (invalid === 'third-recovery') {
      await recover();
      await recordMissionClosure(fixture.root, ID, 'controller-stop', 'void-harness:mission.dispatch');
    }
    const before = await read();
    await expect(recover()).rejects.toThrow(invalid === 'action-between' ? 'ambiguous-effect' : 'no-recovery-progress');
    expect(await read()).toEqual(before);
  } finally { vi.unstubAllEnvs(); }
});
