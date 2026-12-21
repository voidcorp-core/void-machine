// Generated from packages/hook-runner/src/version-check-cli.ts by pnpm derive; do not edit.

import { spawnSync } from "node:child_process";
import { existsSync as existsSync2, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname as dirname2, join as join2 } from "node:path";

import { existsSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
var MAX_HOOK_INPUT_BYTES = 1024 * 1024;
var MAX_CI_CONTENT_BYTES = 8 * 1024 * 1024;
function physicalPath(path) {
  const absolute = resolve(path);
  let existing = absolute;
  const suffix = [];
  while (true) {
    try {
      return join(realpathSync(existing), ...suffix);
    } catch {
      const parent = dirname(existing);
      if (parent === existing) return absolute;
      suffix.unshift(basename(existing));
      existing = parent;
    }
  }
}
function discoverProjectRoot(start) {
  let current = physicalPath(start);
  while (true) {
    if (existsSync(join(current, ".void", "config.json")) || existsSync(join(current, ".git"))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) return physicalPath(start);
    current = parent;
  }
}

var SEMVER_TRIPLE = /^(\d{1,10})\.(\d{1,10})\.(\d{1,10})$/;
function clean(raw) {
  return raw.trim().replace(/^v/, "");
}
function triple(raw) {
  const match = SEMVER_TRIPLE.exec(clean(raw)) ?? void 0;
  if (match === void 0) return void 0;
  const parts = [Number(match[1]), Number(match[2]), Number(match[3])];
  return parts.every(Number.isSafeInteger) ? parts : void 0;
}
function unusable(raw) {
  const value = clean(raw);
  if (value === "") return "is empty";
  if (value === "unknown") return "is unknown";
  if (value.includes("-") || value.includes("+")) {
    return "is a prerelease or carries build metadata, which is not comparable";
  }
  return "is not a M.m.p version";
}
function compareFreshness(installed, latest) {
  const local = triple(installed);
  if (local === void 0) {
    return {
      verdict: "unknown",
      installed,
      latest,
      reason: `installed version ${unusable(installed)}`
    };
  }
  const remote = triple(latest);
  if (remote === void 0) {
    return {
      verdict: "unknown",
      installed,
      latest,
      reason: `published version ${unusable(latest)}`
    };
  }
  for (let i = 0; i < 3; i += 1) {
    const mine = local[i] ?? 0;
    const theirs = remote[i] ?? 0;
    if (mine !== theirs) {
      return { verdict: mine < theirs ? "behind" : "ahead", installed, latest };
    }
  }
  return { verdict: "up-to-date", installed, latest };
}

var CHECK_TTL_MS = 24 * 60 * 60 * 1e3;
var RELEASE_TAG = /^v\d+\.\d+\.\d+$/;
var SOURCE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;
var SKILL_NAME = /^[a-z0-9][a-z0-9-]*$/;
var record = (value) => typeof value === "object" && value !== null && !Array.isArray(value) ? value : void 0;
function lockedHarness(lock) {
  const skills = record(record(lock)?.["skills"]);
  const setup = record(skills?.["void-setup"]);
  const source = setup?.["source"];
  const ref = setup?.["ref"];
  if (skills === void 0 || typeof source !== "string" || typeof ref !== "string") return void 0;
  if (!SOURCE.test(source) || source.split("/").some((part) => /^\.+$/.test(part)) || !RELEASE_TAG.test(ref)) {
    return void 0;
  }
  const installed = Object.entries(skills).filter(([name, entry]) => SKILL_NAME.test(name) && record(entry)?.["source"] === source).map(([name]) => name).sort();
  return { source, ref, skills: installed };
}
function freshCache(value, now) {
  const entry = record(value);
  const checkedAt = entry?.["checkedAt"];
  const latest = entry?.["latest"];
  if (typeof checkedAt !== "number" || !Number.isFinite(checkedAt)) return void 0;
  if (latest !== void 0 && (typeof latest !== "string" || !RELEASE_TAG.test(latest))) return void 0;
  const age = now - checkedAt;
  if (age < 0 || age > CHECK_TTL_MS) return void 0;
  return latest === void 0 ? { checkedAt } : { checkedAt, latest };
}
function knownLatest(value) {
  const latest = record(value)?.["latest"];
  return typeof latest === "string" && RELEASE_TAG.test(latest) ? latest : void 0;
}
function latestTag(release) {
  const body = record(release);
  const tag = body?.["tag_name"];
  if (body?.["draft"] === true || body?.["prerelease"] === true) return void 0;
  return typeof tag === "string" && RELEASE_TAG.test(tag) ? tag : void 0;
}
function updateNotice(harness, latest, agents) {
  if (latest === void 0 || compareFreshness(harness.ref, latest).verdict !== "behind") return void 0;
  const command = [
    "npx",
    "skills",
    "add",
    `${harness.source}@${latest}`,
    "-s",
    ...harness.skills,
    "-a",
    ...agents,
    "-y"
  ].join(" ");
  return `Harness update available: ${harness.source} ${harness.ref} -> ${latest}. Tell the person and wait for an explicit yes; never update on your own. After the yes, run \`${command}\`, verify the project, then commit the updated skills and skills-lock.json.`;
}
function skipReason(env, payload) {
  const ci = env["CI"]?.trim().toLowerCase();
  if (ci !== void 0 && ci !== "" && ci !== "false" && ci !== "0" || env["GITHUB_ACTIONS"] === "true") {
    return "ci";
  }
  const input = record(payload);
  if (typeof input?.["agent_id"] === "string" || typeof input?.["agent_type"] === "string") return "worker";
  return void 0;
}

var BUDGET_MS = 1800;
var LOCK_STALE_MS = 1e4;
var started = Date.now();
var remaining = () => BUDGET_MS - (Date.now() - started);
setTimeout(() => process.exit(0), BUDGET_MS).unref();
function apiBase() {
  const override = process.env["SKILLS_VERSION_CHECK_API"]?.trim() ?? "";
  return /^http:\/\/127\.0\.0\.1:\d+$/.test(override) ? override : "https://api.github.com";
}
function cacheFile(source) {
  const xdg = process.env["XDG_CACHE_HOME"]?.trim();
  const home = process.env["HOME"]?.trim() || process.env["USERPROFILE"]?.trim();
  const base = xdg ? xdg : home ? join2(home, ".cache") : void 0;
  return base === void 0 ? void 0 : join2(base, "skills-version-check", `${source.replace("/", "__")}.json`);
}
function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return void 0;
  }
}
function cleanTree(root) {
  const status = spawnSync("git", ["--no-optional-locks", "status", "--porcelain"], {
    cwd: root,
    encoding: "utf8",
    timeout: Math.max(1, remaining()),
    stdio: ["ignore", "pipe", "ignore"]
  });
  return status.status === 0 && status.stdout.trim() === "";
}
function acquire(lock) {
  try {
    writeFileSync(lock, "", { flag: "wx" });
    return true;
  } catch {
    try {
      if (Date.now() - statSync(lock).mtimeMs < LOCK_STALE_MS) return false;
      unlinkSync(lock);
      writeFileSync(lock, "", { flag: "wx" });
      return true;
    } catch {
      return false;
    }
  }
}
async function fetchLatest(source) {
  try {
    const response = await fetch(`${apiBase()}/repos/${source}/releases/latest`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "skills-version-check" },
      signal: AbortSignal.timeout(Math.max(1, remaining() - 100))
    });
    return response.ok ? latestTag(await response.json()) : void 0;
  } catch {
    return void 0;
  }
}
async function latestRelease(source) {
  const file = cacheFile(source);
  if (file === void 0) return void 0;
  const stored = readJson(file);
  const cached = freshCache(stored, Date.now());
  if (cached !== void 0) return cached.latest;
  mkdirSync(dirname2(file), { recursive: true });
  const lock = `${file}.lock`;
  if (!acquire(lock)) return void 0;
  try {
    const latest = await fetchLatest(source) ?? knownLatest(stored);
    const entry = latest === void 0 ? { checkedAt: Date.now() } : { checkedAt: Date.now(), latest };
    writeFileSync(`${file}.tmp`, JSON.stringify(entry));
    renameSync(`${file}.tmp`, file);
    return latest;
  } finally {
    try {
      unlinkSync(lock);
    } catch {
    }
  }
}
async function readPayload() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.byteLength;
    if (size > 64 * 1024) return void 0;
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return void 0;
  }
}
async function main() {
  if (skipReason(process.env, await readPayload()) !== void 0) return;
  const root = discoverProjectRoot(process.cwd());
  const harness = lockedHarness(readJson(join2(root, "skills-lock.json")));
  if (harness === void 0 || !cleanTree(root)) return;
  const latest = await latestRelease(harness.source);
  const agents = [["claude-code", ".claude"], ["codex", ".codex"]].filter(([, marker]) => existsSync2(join2(root, marker ?? ""))).map(([agent]) => agent ?? "");
  const notice = updateNotice(harness, latest, agents.length > 0 ? agents : ["claude-code", "codex"]);
  if (notice !== void 0 && remaining() > 0) {
    process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: notice } })}
`);
  }
}
try {
  await main();
} catch {
}
