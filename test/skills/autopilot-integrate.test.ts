/**
 * The autopilot lands a ticket on a local integration branch only on an independent verdict
 * bound to the exact change and a green verification of the exact commit, never on a
 * protected path, and never after a unit wrote the Git state its neighbours share
 * (adr:559cdd1c). These tests drive the scripts on real repositories.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SCRIPTS = join(ROOT, 'packages/core/src/skills/void-autopilot/scripts');
const GLOBAL = join(mkdtempSync(join(tmpdir(), 'autopilot-gitconfig-')), 'config');
writeFileSync(GLOBAL, '[user]\n\tname = Test\n\temail = test@example.invalid\n');
const { GIT_DIR, GIT_WORK_TREE, GIT_TEMPLATE_DIR, GIT_INDEX_FILE, ...inherited } = process.env;
const ENV = { ...inherited, GIT_CONFIG_GLOBAL: GLOBAL, GIT_CONFIG_NOSYSTEM: '1' };

const dirs: string[] = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });
const temp = (prefix: string) => { const dir = mkdtempSync(join(tmpdir(), prefix)); dirs.push(dir); return dir; };

function git(dir: string, ...args: string[]): string {
  const run = spawnSync('git', args, { cwd: dir, encoding: 'utf8', env: ENV });
  if (run.status !== 0) throw new Error(`git ${args.join(' ')}: ${run.stderr}`);
  return run.stdout.trim();
}

type Result = { ok: boolean; reason?: string; [key: string]: unknown };
function script(name: string, dir: string, ...args: string[]): Result & { status: number | null } {
  const run = spawnSync('node', [join(SCRIPTS, name), ...args], { cwd: dir, encoding: 'utf8', env: ENV });
  return { ...(JSON.parse(run.stdout.trim().split('\n').at(-1) ?? '{}') as Result), status: run.status };
}
const integrate = (dir: string, ...args: string[]) => script('integrate.mjs', dir, ...args);

function commit(dir: string, file: string, content: string, message = `change ${file}`) {
  writeFileSync(join(dir, file), content);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', message);
  return git(dir, 'rev-parse', 'HEAD');
}

/** A repository on develop with an origin, a local integration branch and one worker. */
function project(files: Record<string, string> = {}) {
  const origin = temp('autopilot-origin-');
  git(origin, 'init', '-q', '--bare', '-b', 'develop');
  const repo = temp('autopilot-repo-');
  git(repo, 'init', '-q', '-b', 'develop');
  commit(repo, 'app.ts', APP(1, 1), 'initial');
  commit(repo, 'other.ts', 'export const b = 1;\n', 'other');
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(join(repo, file, '..'), { recursive: true });
    writeFileSync(join(repo, file), content);
  }
  if (Object.keys(files).length > 0) commit(repo, Object.keys(files)[0] ?? '', files[Object.keys(files)[0] ?? ''] ?? '', 'fixtures');
  git(repo, 'remote', 'add', 'origin', origin);
  git(repo, 'push', '-q', 'origin', 'develop');
  expect(integrate(repo, 'start', '--integration', 'autopilot/run', '--base', 'develop').ok).toBe(true);
  const wt = join(temp('autopilot-wt-'), 'T-1');
  const seated = integrate(repo, 'worker', '--ticket', 'T-1', '--branch', 'feat/t-1', '--integration', 'autopilot/run',
    '--path', wt, '--protect', 'develop');
  expect(seated.ok, seated.reason).toBe(true);
  return { repo, wt };
}

/** Five lines, so a change to the first and a change to the last merge without conflict. */
const APP = (a: number, z: number) => `export const a = ${a};\n\n\n\nexport const z = ${z};\n`;
const tip = (repo: string) => git(repo, 'rev-parse', 'autopilot/run');
const PASS = { verdict: 'pass', findings: [{ classification: 'advisory', summary: 'naming' }] };

/** Reviews the worker's head as the coordinator would, with the reviewer's answer. */
function reviewAndRecord(repo: string, verdict: unknown = PASS, reviewer = 'reviewer-1') {
  const head = git(repo, 'rev-parse', 'feat/t-1');
  const path = join(temp('autopilot-review-'), head.slice(0, 8));
  const prepared = integrate(repo, 'review', '--ticket', 'T-1', '--branch', 'feat/t-1', '--integration', 'autopilot/run', '--path', path);
  expect(prepared.ok, prepared.reason).toBe(true);
  const file = join(temp('autopilot-verdict-'), 'verdict.json');
  const bound = verdict !== null && typeof verdict === 'object' && !('review' in verdict)
    ? { ...verdict, review: { reviewedCommit: head } } : verdict;
  writeFileSync(file, JSON.stringify(bound));
  return integrate(repo, 'record', '--ticket', 'T-1', '--head', head, '--integration-tip', String(prepared.integrationTip),
    '--path', path, '--writer', 'writer-1', '--reviewer', reviewer, '--verdict', file);
}

const verifyHead = (repo: string, wt: string) => integrate(repo, 'verify', '--path', wt, '--', 'node', '-e', 'process.exit(0)');
const land = (repo: string) =>
  integrate(repo, 'land', '--ticket', 'T-1', '--branch', 'feat/t-1', '--integration', 'autopilot/run', '--expect-tip', tip(repo));

describe('the scripts run however the skill is reached', () => {
  // Installed skills are often reached through a link (`.claude/skills`, macOS `/var`), and a
  // script that compared raw paths exited 0 there having done nothing.
  it('answers through a symlinked folder', () => {
    const link = join(temp('autopilot-link-'), 'scripts');
    symlinkSync(SCRIPTS, link, 'dir');
    for (const name of ['integrate.mjs', 'fingerprint.mjs']) {
      const run = spawnSync('node', [join(link, name)], { encoding: 'utf8', env: ENV });
      expect(run.status, name).toBe(2);
      expect(run.stdout, name).toContain('"ok":false');
    }
  });
});

describe('a ticket lands on the local integration branch', () => {
  it('lands by fast-forward on a clean verdict and a green verification of the exact head', () => {
    const { repo, wt } = project();
    const head = commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    expect(reviewAndRecord(repo).ok).toBe(true);
    expect(verifyHead(repo, wt).ok).toBe(true);
    const landed = land(repo);
    expect(landed, landed.reason).toMatchObject({ ok: true, mode: 'exact' });
    expect(tip(repo)).toBe(head);
    expect(integrate(repo, 'frontier', '--base', 'develop', '--integration', 'autopilot/run').tickets)
      .toMatchObject([{ ticket: 'T-1', head }]);
    expect(integrate(repo, 'publish', '--base', 'develop', '--integration', 'autopilot/run'))
      .toMatchObject({ ok: true, tickets: [{ ticket: 'T-1', reviewedHead: head, mode: 'exact' }] });
  });

  it('refuses a head without a verdict, with a blocking verdict, or without a green verification', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    expect(verifyHead(repo, wt).ok).toBe(true);
    expect(land(repo).reason).toMatch(/no clean verdict/);
    const blocking = { verdict: 'changes-requested', findings: [{ classification: 'blocking', summary: 'bug', consequence: 'a = 2 breaks x' }] };
    expect(reviewAndRecord(repo, blocking)).toMatchObject({ ok: true, clean: false, roundsBlocked: 1 });
    expect(land(repo).reason).toMatch(/blocks/);

    const second = project();
    commit(second.wt, 'app.ts', 'export const a = 3;\n', 'feat: a\n\nVoid-Ticket: T-1');
    expect(reviewAndRecord(second.repo).ok).toBe(true);
    expect(land(second.repo).reason).toMatch(/no green verification/);
  });

  it('refuses a branch whose commits do not name the ticket, or name another one', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a');
    reviewAndRecord(repo);
    verifyHead(repo, wt);
    expect(land(repo).reason).toMatch(/Void-Ticket: T-1/);

    const other = project();
    commit(other.wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    commit(other.wt, 'other.ts', 'export const b = 2;\n', 'feat: b\n\nVoid-Ticket: T-2');
    reviewAndRecord(other.repo);
    verifyHead(other.repo, other.wt);
    expect(land(other.repo)).toMatchObject({ ok: false, tickets: ['T-2'] });
  });

  it('sends a protected path from the floor to a person, whatever its case, depth or encoding', () => {
    const { repo, wt } = project();
    mkdirSync(join(wt, '.github/workflows'), { recursive: true });
    mkdirSync(join(wt, 'pkg'));
    writeFileSync(join(wt, '.github/workflows/déploie.yml'), 'on: push\n');
    writeFileSync(join(wt, 'pkg/agents.md'), 'rules\n');
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    verifyHead(repo, wt);
    expect(land(repo)).toMatchObject({ ok: false, protected: ['.github/workflows/déploie.yml', 'pkg/agents.md'] });
  });

  it('adds the protected paths the integration tip lists', () => {
    const { repo, wt } = project({ '.void/protected-paths': '# judged by a person\nsecret-zone/**\n' });
    mkdirSync(join(wt, 'secret-zone'));
    commit(wt, 'secret-zone/rule.ts', 'export const r = 1;\n', 'feat: r\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    verifyHead(repo, wt);
    expect(land(repo)).toMatchObject({ ok: false, protected: ['secret-zone/rule.ts'] });
  });

  it('refuses when the integration tip differs from the one the coordinator read', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    verifyHead(repo, wt);
    const read = tip(repo);
    const moved = git(repo, 'commit-tree', '-p', read, '-m', 'moved', `${read}^{tree}`);
    git(repo, 'update-ref', 'refs/heads/autopilot/run', moved);
    const result = integrate(repo, 'land', '--ticket', 'T-1', '--branch', 'feat/t-1', '--integration', 'autopilot/run', '--expect-tip', read);
    expect(result.reason).toMatch(/moved since it was read/);
    expect(tip(repo)).toBe(moved);
  });

  it('refuses a head that does not contain the integration tip', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    const read = tip(repo);
    const moved = git(repo, 'commit-tree', '-p', read, '-m', 'moved', `${read}^{tree}`);
    git(repo, 'update-ref', 'refs/heads/autopilot/run', moved);
    expect(land(repo).reason).toMatch(/merge the integration tip/);
  });
});

describe('a verdict follows its change, not its commit', () => {
  /** A neighbour lands a commit touching `file` on the integration branch; the worker merges it. */
  function neighbourLands(repo: string, wt: string, file: string) {
    const read = tip(repo);
    const side = join(temp('autopilot-side-'), 'side');
    git(repo, 'worktree', 'add', '-q', '--detach', side, read);
    const moved = commit(side, file, `// neighbour\n${file === 'app.ts' ? 'export const a = 1;\n' : 'export const b = 1;\n'}`);
    git(repo, 'update-ref', 'refs/heads/autopilot/run', moved, read);
    git(wt, 'merge', '-q', '--no-edit', 'autopilot/run');
  }

  it('keeps the verdict when the new base touched none of the ticket files and the head is verified', () => {
    const { repo, wt } = project();
    const reviewed = commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    expect(reviewAndRecord(repo).ok).toBe(true);
    neighbourLands(repo, wt, 'other.ts');
    expect(land(repo).reason).toMatch(/no green verification/);
    expect(verifyHead(repo, wt).ok).toBe(true);
    expect(land(repo)).toMatchObject({ ok: true, mode: 'reused', reviewedHead: reviewed });
  });

  it('asks for a new review when the new base touched a ticket file', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', APP(2, 1), 'feat: a\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    const read = tip(repo);
    const side = join(temp('autopilot-side-'), 'side');
    git(repo, 'worktree', 'add', '-q', '--detach', side, read);
    const moved = commit(side, 'app.ts', APP(1, 9));
    git(repo, 'update-ref', 'refs/heads/autopilot/run', moved, read);
    git(wt, 'merge', '-q', '--no-edit', 'autopilot/run');
    verifyHead(repo, wt);
    expect(land(repo).reason).toMatch(/no clean verdict/);
  });

  it('never steps over a later blocking verdict on the same change', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', APP(2, 1), 'feat: a\n\nVoid-Ticket: T-1');
    expect(reviewAndRecord(repo).ok).toBe(true);
    neighbourLands(repo, wt, 'other.ts');
    const blocking = { verdict: 'changes-requested', findings: [{ classification: 'blocking', summary: 'clash', consequence: 'b breaks a' }] };
    expect(reviewAndRecord(repo, blocking)).toMatchObject({ ok: true, clean: false });
    const read = tip(repo);
    const side = join(temp('autopilot-side-'), 'side2');
    git(repo, 'worktree', 'add', '-q', '--detach', side, read);
    git(repo, 'update-ref', 'refs/heads/autopilot/run', commit(side, 'third.ts', 'export const c = 1;\n'), read);
    git(wt, 'merge', '-q', '--no-edit', 'autopilot/run');
    verifyHead(repo, wt);
    expect(land(repo).reason).toMatch(/no clean verdict/);
  });

  it('asks for a new review when only whitespace changed after the verdict', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    commit(wt, 'app.ts', 'export const a =  2;\n', 'style\n\nVoid-Ticket: T-1');
    verifyHead(repo, wt);
    expect(land(repo).reason).toMatch(/no clean verdict/);
  });
});

describe('the review record holds only an independent, coherent and untouched reading', () => {
  it('refuses a reviewer that is the writer, a contradictory verdict, and a second verdict on one head', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    expect(reviewAndRecord(repo, PASS, 'writer-1').reason).toMatch(/must not be the writer/);
    const contradictory = { verdict: 'pass', findings: [{ classification: 'blocking', summary: 'bug', consequence: 'x' }] };
    expect(reviewAndRecord(repo, contradictory).reason).toMatch(/passes but lists blocking/);
    const unscenarioed = { verdict: 'changes-requested', findings: [{ classification: 'blocking', summary: 'bug' }] };
    expect(reviewAndRecord(repo, unscenarioed).reason).toMatch(/concrete consequence/);
    const unclassified = { verdict: 'changes-requested', findings: [{ summary: 'bug', consequence: 'x' }] };
    expect(reviewAndRecord(repo, unclassified).reason).toMatch(/reviewSubject and reviewScope/);
    expect(reviewAndRecord(repo, { verdict: 'degraded', findings: [] }).reason).toMatch(/could not judge/);
    expect(reviewAndRecord(repo, { verdict: 'blocked', findings: [] }).reason).toMatch(/could not judge/);
    const elsewhere = { ...PASS, review: { reviewedCommit: 'a'.repeat(40) } };
    expect(reviewAndRecord(repo, elsewhere).reason).toMatch(/reviewedCommit/);
    expect(reviewAndRecord(repo).ok).toBe(true);
    expect(reviewAndRecord(repo).reason).toMatch(/immutable/);
  });

  it('sends a blocked verdict with blocking findings back to the worker', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    const blocked = { verdict: 'blocked', findings: [{ classification: 'blocking', summary: 'data loss', consequence: 'rows vanish' }] };
    expect(reviewAndRecord(repo, blocked)).toMatchObject({ ok: true, clean: false, roundsBlocked: 1 });
    verifyHead(repo, wt);
    expect(land(repo).reason).toMatch(/blocks/);
  });

  it('refuses a verdict when the review worktree was written to', () => {
    const { repo, wt } = project();
    const head = commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    const path = join(temp('autopilot-review-'), 'r');
    const prepared = integrate(repo, 'review', '--ticket', 'T-1', '--branch', 'feat/t-1', '--integration', 'autopilot/run', '--path', path);
    writeFileSync(join(path, 'app.ts'), 'tampered\n');
    const file = join(temp('autopilot-verdict-'), 'v.json');
    writeFileSync(file, JSON.stringify(PASS));
    expect(integrate(repo, 'record', '--ticket', 'T-1', '--head', head, '--integration-tip', String(prepared.integrationTip),
      '--path', path, '--writer', 'w', '--reviewer', 'r', '--verdict', file).reason).toMatch(/reads only/);
  });

  it('lists the hunks that weaken a proof for the reviewer', () => {
    const { repo, wt } = project();
    commit(wt, 'app.test.ts', "it('works', () => {});\nit('fails', () => {});\n", 'test');
    commit(wt, 'app.test.ts', "it.skip('works', () => {});\ntry { run(); } catch {}\nconst timeout = 99999;\n", 'weaken\n\nVoid-Ticket: T-1');
    git(wt, 'commit', '-q', '--allow-empty', '-m', 'ci\n\nVoid-Ticket: T-1');
    const prepared = integrate(repo, 'review', '--ticket', 'T-1', '--branch', 'feat/t-1', '--integration', 'autopilot/run',
      '--path', join(temp('autopilot-review-'), 'r'));
    const kinds = (prepared.weakening as { kind: string }[]).map((item) => item.kind);
    expect(kinds).toEqual(expect.arrayContaining(['skipped-or-focused', 'empty-catch', 'relaxed-limit']));
  });

  it('lists the tests of a deleted test file as removed', () => {
    const { repo } = project({ 'old.test.ts': "it('keeps x', () => {});\n" });
    const wt2 = join(temp('autopilot-wt-'), 'T-2');
    integrate(repo, 'worker', '--ticket', 'T-2', '--branch', 'feat/t-2', '--integration', 'autopilot/run', '--path', wt2, '--protect', 'develop');
    git(wt2, 'rm', '-q', 'old.test.ts');
    git(wt2, 'commit', '-q', '-m', 'drop\n\nVoid-Ticket: T-2');
    const prepared = integrate(repo, 'review', '--ticket', 'T-2', '--branch', 'feat/t-2', '--integration', 'autopilot/run',
      '--path', join(temp('autopilot-review-'), 'r'));
    expect(prepared.weakening).toMatchObject([{ file: 'old.test.ts', kind: 'test-removed' }]);
  });
});

describe('a worker stays commit-only', () => {
  it('cannot push from its worktree', () => {
    const { wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n');
    expect(spawnSync('git', ['push', 'origin', 'HEAD'], { cwd: wt, env: ENV }).status).not.toBe(0);
  });

  it('blocks the landing when the shared Git state changed or its branch reached a remote', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    verifyHead(repo, wt);
    git(wt, 'tag', 'stray');
    expect(land(repo)).toMatchObject({ ok: false, changed: ['tags'] });
    git(repo, 'tag', '-d', 'stray');
    git(repo, 'update-ref', 'refs/remotes/origin/feat/t-1', 'feat/t-1');
    expect(land(repo)).toMatchObject({ ok: false, pushed: ['refs/remotes/origin/feat/t-1'] });
    git(repo, 'update-ref', '-d', 'refs/remotes/origin/feat/t-1');
    git(repo, 'config', '--worktree', 'core.hooksPath', '/elsewhere');
    expect(land(repo)).toMatchObject({ ok: false, changed: ['mainWorktree'] });
  });

  it('blocks the landing when the worker worktree stopped refusing pushes', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    verifyHead(repo, wt);
    git(wt, 'config', '--worktree', '--add', 'remote.origin.pushurl', join(temp('autopilot-elsewhere-'), 'x.git'));
    expect(land(repo).reason).toMatch(/no longer refuses pushes/);
  });

  it('records the baseline once, so a unit cannot re-record the state it left', () => {
    const { repo } = project();
    expect(script('fingerprint.mjs', repo, 'before', '--ticket', 'T-1', '--protect', 'develop').reason).toMatch(/already recorded/);
    for (const name of ['origin/develop', 'refs/heads/develop', 'heads/develop', 'remotes/origin/develop']) {
      expect(script('fingerprint.mjs', repo, 'before', '--ticket', 'T-9', '--protect', name).reason).toMatch(/short local branch name/);
    }
  });
});

describe('the final pull request', () => {
  it('refuses an integration branch that carries a protected path', () => {
    const { repo } = project();
    const side = join(temp('autopilot-side-'), 'side');
    git(repo, 'worktree', 'add', '-q', '--detach', side, tip(repo));
    const moved = commit(side, 'CLAUDE.md', 'x\n', 'docs\n\nVoid-Ticket: T-9');
    git(repo, 'update-ref', 'refs/heads/autopilot/run', moved);
    expect(integrate(repo, 'publish', '--base', 'develop', '--integration', 'autopilot/run'))
      .toMatchObject({ ok: false, protected: ['CLAUDE.md'] });
  });

  it('refuses a commit that reached the branch without a recorded landing, trailer or not', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', 'export const a = 2;\n', 'feat: a\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    verifyHead(repo, wt);
    expect(land(repo).ok).toBe(true);
    const side = join(temp('autopilot-side-'), 'side');
    git(repo, 'worktree', 'add', '-q', '--detach', side, tip(repo));
    const stray = commit(side, 'other.ts', 'export const b = 5;\n', 'no trailer');
    git(repo, 'update-ref', 'refs/heads/autopilot/run', stray);
    expect(integrate(repo, 'publish', '--base', 'develop', '--integration', 'autopilot/run'))
      .toMatchObject({ ok: false, unproven: stray });
  });

  it('rebuilds a protected ticket alone on the base, without the tickets already landed', () => {
    const { repo, wt } = project();
    mkdirSync(join(wt, '.github'));
    writeFileSync(join(wt, '.github/ci.yml'), 'on: push\n');
    commit(wt, 'app.ts', APP(2, 1), 'ci: gate\n\nVoid-Ticket: T-1');
    const side = join(temp('autopilot-side-'), 'side');
    git(repo, 'worktree', 'add', '-q', '--detach', side, tip(repo));
    const landed = commit(side, 'other.ts', 'export const b = 9;\n', 'feat: b\n\nVoid-Ticket: T-0');
    git(repo, 'update-ref', 'refs/heads/autopilot/run', landed);
    // The worker's last commit is its merge of the integration tip, as the loop asks.
    git(wt, 'merge', '-q', '--no-edit', 'autopilot/run');
    const isolate = () => integrate(repo, 'isolate', '--ticket', 'T-1', '--branch', 'feat/t-1', '--integration', 'autopilot/run',
      '--base', 'develop', '--target', 'feat/t-1-protected');
    const built = isolate();
    expect(built, built.reason).toMatchObject({ ok: true, files: ['.github/ci.yml', 'app.ts'] });
    expect(git(repo, 'rev-parse', 'feat/t-1-protected^')).toBe(git(repo, 'rev-parse', 'develop'));
    expect(git(repo, 'log', '-1', '--format=%(trailers:key=Void-Ticket,valueonly)', 'feat/t-1-protected')).toBe('T-1');
    expect(git(repo, 'log', '-1', '--format=%s', 'feat/t-1-protected')).toBe('ci: gate');
    expect(isolate().reason).toMatch(/already exists/);
  });

  it('takes a base that moved through a recorded merge, and refuses a conflicting one', () => {
    const { repo, wt } = project();
    commit(wt, 'app.ts', APP(2, 1), 'feat: a\n\nVoid-Ticket: T-1');
    reviewAndRecord(repo);
    verifyHead(repo, wt);
    expect(land(repo).ok).toBe(true);
    commit(repo, 'other.ts', 'export const b = 7;\n', 'protected ticket merged by a person');
    const synced = integrate(repo, 'sync', '--integration', 'autopilot/run', '--base', 'develop', '--expect-tip', tip(repo));
    expect(synced).toMatchObject({ ok: true, synced: true });
    expect(integrate(repo, 'publish', '--base', 'develop', '--integration', 'autopilot/run'))
      .toMatchObject({ ok: true, tickets: [{ ticket: 'T-1' }] });
    commit(repo, 'app.ts', APP(3, 1), 'clashes with T-1');
    expect(integrate(repo, 'sync', '--integration', 'autopilot/run', '--base', 'develop', '--expect-tip', tip(repo)).reason)
      .toMatch(/conflicts/);
  });
});
