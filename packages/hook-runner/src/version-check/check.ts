// Pure decisions of the 9.0 version check: what the lock pins, whether a cached
// answer still holds, and the notice that proposes an update. No I/O, no clock.
import { compareFreshness } from '../freshness/compare.js';

/** One day: a session start almost never pays for the network, a release is seen the next day. */
export const CHECK_TTL_MS = 24 * 60 * 60 * 1000;
/** Only a stable release tag is a pin worth comparing; a branch or a prerelease stays silent. */
const RELEASE_TAG = /^v\d+\.\d+\.\d+$/;
// Owner and repository start alphanumeric, so neither reads as a command option.
const SOURCE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;
const SKILL_NAME = /^[a-z0-9][a-z0-9-]*$/;

const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) // allow-null: narrowing parsed JSON
    ? value as Record<string, unknown>
    : undefined;

export interface LockedHarness {
  readonly source: string;
  readonly ref: string;
  readonly skills: readonly string[];
}

/** The harness as skills-lock.json pins it, through its void-setup entry. */
export function lockedHarness(lock: unknown): LockedHarness | undefined {
  const skills = record(record(lock)?.['skills']);
  const setup = record(skills?.['void-setup']);
  const source = setup?.['source'];
  const ref = setup?.['ref'];
  if (skills === undefined || typeof source !== 'string' || typeof ref !== 'string') return undefined;
  if (!SOURCE.test(source) || source.split('/').some((part) => /^\.+$/.test(part)) || !RELEASE_TAG.test(ref)) {
    return undefined;
  }
  const installed = Object.entries(skills)
    .filter(([name, entry]) => SKILL_NAME.test(name) && record(entry)?.['source'] === source)
    .map(([name]) => name)
    .sort();
  return { source, ref, skills: installed };
}

export interface CacheEntry {
  /** Epoch milliseconds of the last attempt, successful or not. */
  readonly checkedAt: number;
  /** The latest release tag, absent when the attempt found none (offline, rate limit). */
  readonly latest?: string;
}

/** The cached answer while it is younger than a day; a future stamp is never trusted. */
export function freshCache(value: unknown, now: number): CacheEntry | undefined {
  const entry = record(value);
  const checkedAt = entry?.['checkedAt'];
  const latest = entry?.['latest'];
  if (typeof checkedAt !== 'number' || !Number.isFinite(checkedAt)) return undefined;
  if (latest !== undefined && (typeof latest !== 'string' || !RELEASE_TAG.test(latest))) return undefined;
  const age = now - checkedAt;
  if (age < 0 || age > CHECK_TTL_MS) return undefined;
  return latest === undefined ? { checkedAt } : { checkedAt, latest };
}

/** The release tag an expired entry still remembers, kept when a refresh finds nothing. */
export function knownLatest(value: unknown): string | undefined {
  const latest = record(value)?.['latest'];
  return typeof latest === 'string' && RELEASE_TAG.test(latest) ? latest : undefined;
}

/** The tag of a GitHub "latest release" document, only when published and stable. */
export function latestTag(release: unknown): string | undefined {
  const body = record(release);
  const tag = body?.['tag_name'];
  if (body?.['draft'] === true || body?.['prerelease'] === true) return undefined;
  return typeof tag === 'string' && RELEASE_TAG.test(tag) ? tag : undefined;
}

/** A proposal, never an action: the agent asks, and only the person's yes runs the command. */
export function updateNotice(
  harness: LockedHarness,
  latest: string | undefined,
  agents: readonly string[],
): string | undefined {
  if (latest === undefined || compareFreshness(harness.ref, latest).verdict !== 'behind') return undefined;
  const command = ['npx', 'skills', 'add', `${harness.source}@${latest}`, '-s', ...harness.skills,
    '-a', ...agents, '-y'].join(' ');
  return `Harness update available: ${harness.source} ${harness.ref} -> ${latest}. `
    + 'Tell the person and wait for an explicit yes; never update on your own. '
    + `After the yes, run \`${command}\`, verify the project, then commit the updated skills and skills-lock.json.`;
}

type Environment = Readonly<Record<string, string | undefined>>;

/** CI never asks a person; a spawned worker is not the session that decides an update. */
export function skipReason(env: Environment, payload: unknown): 'ci' | 'worker' | undefined {
  const ci = env['CI']?.trim().toLowerCase();
  if ((ci !== undefined && ci !== '' && ci !== 'false' && ci !== '0') || env['GITHUB_ACTIONS'] === 'true') {
    return 'ci';
  }
  const input = record(payload);
  if (typeof input?.['agent_id'] === 'string' || typeof input?.['agent_type'] === 'string') return 'worker';
  return undefined;
}
