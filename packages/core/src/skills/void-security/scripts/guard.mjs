// Generated from packages/hook-runner/src/secret-guard-cli.ts by pnpm derive; do not edit.

function refusal(agentRuntime2, reason) {
  if (agentRuntime2 !== "codex") return { stdout: "", stderr: reason, exitCode: 2 };
  const denial = JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: reason.trimEnd()
    }
  }).replace(
    /[\u007f-￿]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`
  );
  return { stdout: `${denial}
`, stderr: "", exitCode: 0 };
}

import { existsSync, realpathSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
var MAX_HOOK_INPUT_BYTES = 1024 * 1024;
var MAX_CI_CONTENT_BYTES = 8 * 1024 * 1024;
var BINARY_INPUT_MESSAGE = "HOOK_INPUT_BINARY: a NUL byte in the tool payload. A source file holding one is dropped from the project graph, and no diff shows it. A fixture that needs the byte builds it (String.fromCharCode(0), Buffer.concat) instead of holding it literally.";
function containsNul(value) {
  if (typeof value === "string") return value.includes("\0");
  if (Array.isArray(value)) return value.some((item) => containsNul(item));
  if (typeof value !== "object" || value === null) return false;
  return Object.values(value).some((item) => containsNul(item));
}
function parseHookText(input) {
  if (input.byteLength > MAX_HOOK_INPUT_BYTES) {
    throw new Error("HOOK_INPUT_TOO_LARGE");
  }
  return decodeText(input);
}
function decodeText(input) {
  const text = new TextDecoder("utf-8", { fatal: true }).decode(input);
  if (text.includes("\0")) throw new Error(BINARY_INPUT_MESSAGE);
  return text;
}
function parseHookPayload(input) {
  const text = parseHookText(input);
  const parsed = JSON.parse(text);
  if (containsNul(parsed)) throw new Error(BINARY_INPUT_MESSAGE);
  return parsed;
}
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

function allow(code = "ALLOW", message = "allowed") {
  return { allow: true, code, message, evidence: [] };
}
function block(code, message, evidence) {
  return { allow: false, code, message, evidence };
}

var HIGH_CONFIDENCE = [
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}/,
  /\bgh[posru]_[A-Za-z0-9]{36}/,
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/,
  /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/,
  /\bsk-(?:ant|proj)-[A-Za-z0-9_-]{40,}\b/,
  /\bsk-[A-Za-z0-9]{40,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
  /\bAIza[0-9A-Za-z_-]{35}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/
];
var GENERIC_ASSIGNMENT = /(?:_KEY|_SECRET|_TOKEN|_PASSWORD|_PASSWD|_APIKEY)["' ]*[:=]\s*["']([A-Za-z0-9+/=_-]{24,})["']/gi;
var CAMEL_ASSIGNMENT = /\b[a-z][A-Za-z0-9_$]*(?:Key|Secret|Token|Password|Passwd)["' ]*[:=]\s*["']([A-Za-z0-9+/=_-]{24,})["']/g;
var PLACEHOLDER = /process\.env|import\.meta\.env|xxx|changeme|example|redacted|your[-_]|<[a-z]|placeholder|todo/i;
var EXEMPT_PATH = /\.(?:test|spec)\.|\/__tests__\/|\/__fixtures__\/|\/fixtures\/|\/__generated__\//;
var CREDENTIAL_SOURCE_MODULE = /(?:secret|credential)[^/]*\.(?:[cm]?[jt]s|[jt]sx)$/i;
function lineHasSecret(line, checkGeneric) {
  if (line.includes("allow-secret-pattern:")) return false;
  if (HIGH_CONFIDENCE.some((pattern) => pattern.test(line))) return true;
  if (!checkGeneric) return false;
  for (const pattern of [GENERIC_ASSIGNMENT, CAMEL_ASSIGNMENT]) {
    for (const assignment of line.matchAll(pattern)) {
      const value = assignment[1] ?? "";
      if (PLACEHOLDER.test(value)) continue;
      if (/^[0-9a-f]+$/i.test(value) || /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) {
        continue;
      }
      if (/[A-Za-z]/.test(value) && /[0-9]/.test(value)) return true;
    }
  }
  return false;
}
function secretContent(edits) {
  const evidence = [];
  for (const edit of edits) {
    const path = edit.path.replaceAll("\\", "/");
    const checkGeneric = !EXEMPT_PATH.test(path) || CREDENTIAL_SOURCE_MODULE.test(path);
    edit.addedContent.split(/\r?\n/).forEach((line, index) => {
      if (lineHasSecret(line, checkGeneric)) evidence.push(`${edit.path}:${index + 1}`);
    });
  }
  return evidence.length === 0 ? allow() : block("SECRET_IN_CONTENT", "secret-in-content: likely secret detected in edited content", evidence);
}

import { basename as basename2 } from "node:path";
function isSecretEnvironment(path) {
  const base = basename2(path.replaceAll("\\", "/").toLowerCase());
  return /^\.env(?:\..+)?$/.test(base) && !/\.(?:example|sample|template|dist)$/.test(base);
}
function secretPathReason(path, shellWrite) {
  const base = basename2(path.replaceAll("\\", "/").toLowerCase());
  if (isSecretEnvironment(path)) return "environment file with secrets";
  if (/\.(?:pem|key|p12|pfx|keystore|jks|asc)$/.test(base) || /^id_(?:rsa|ed25519|ecdsa|dsa)$/.test(base)) {
    return "private key / certificate";
  }
  if (/(?:\.npmrc|\.netrc|\.pgpass)$/.test(base)) return "credential file";
  const sourceModule = /\.(?:[cm]?[jt]s|[jt]sx)$/.test(base);
  if (!base.endsWith(".md") && (!sourceModule || shellWrite) && /(?:secret|credential)/.test(base)) {
    return sourceModule && shellWrite ? "credential-named source module with unavailable shell content; use Write/Edit or apply_patch" : "credential file";
  }
  return void 0;
}

var REDIRECTION = /(?:^|\s)(?:\d*|&)>{1,2}\s*("[^"]*"|'[^']*'|[^\s;|&<>]+)/g;
var TEE = /(?:^|[\s|])tee\s+(?:-a\s+)?("[^"]*"|'[^']*'|[^\s;|&<>-][^\s;|&<>]*)/g;
function unquote(target) {
  const quoted2 = /^(["'])(.*)\1$/.exec(target);
  return quoted2?.[2] ?? target;
}
function shellWriteTargets(command) {
  const targets = /* @__PURE__ */ new Set();
  for (const pattern of [REDIRECTION, TEE]) {
    for (const match of command.matchAll(pattern)) {
      const target = match[1];
      if (target === void 0) continue;
      const path = unquote(target);
      if (path !== "") targets.add(path);
    }
  }
  return [...targets].sort();
}

import { basename as basename3 } from "node:path";
function isShellTool(tool) {
  return ["Bash", "shell", "shell_command", "exec_command"].includes(tool);
}
function words(command) {
  return (command.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s;|&<>"'\\])+|[;|&<>]+|\n/g) ?? []).map((word) => ({
    control: /^[;|&<>]+$|^\n$/.test(word),
    value: word.replace(
      /"((?:\\.|[^"\\])*)"|'([^']*)'|\\(.)/g,
      (_match, double, single, escaped) => double ?? single ?? escaped ?? ""
    )
  }));
}
var READERS = /* @__PURE__ */ new Set(["cat", "head", "tail", "sed", "grep", "rg"]);
var VALUE_OPTIONS = {
  head: ["-n", "-c", "--lines", "--bytes"],
  tail: ["-n", "-c", "--lines", "--bytes"],
  grep: [
    "-A",
    "-B",
    "-C",
    "--after-context",
    "--before-context",
    "--context",
    "-m",
    "--max-count",
    "--exclude-dir",
    "-d",
    "--directories"
  ],
  rg: [
    "-A",
    "-B",
    "-C",
    "--after-context",
    "--before-context",
    "--context",
    "-m",
    "--max-count",
    "--encoding",
    "--max-depth",
    "--maxdepth",
    "-t",
    "--type",
    "-T",
    "--type-not",
    "--color",
    "--colors"
  ]
};
function readArguments(command, args) {
  if (command === "rg" && args.includes("--files")) {
    return { paths: [], unsafeSearch: false, searchPaths: [] };
  }
  const paths = [];
  const searchPaths = [];
  const patternReader = ["grep", "rg", "sed"].includes(command);
  let pattern = !patternReader;
  let options = true;
  let hidden = false;
  let excluded = false;
  let followsLinks = false;
  let unrestricted = 0;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i] ?? "";
    if (options && arg === "--") {
      options = false;
      continue;
    }
    if (options && arg.startsWith("-")) {
      const [flag = "", attached] = arg.split(/=(.*)/s);
      const value = attached ?? args[i + 1] ?? "";
      if (command === "rg" && (flag === "--follow" || /^-[^-]*L/.test(flag))) followsLinks = true;
      if (command === "grep" && (flag === "--dereference-recursive" || /^-[^-]*R/.test(flag))) {
        followsLinks = true;
      }
      if (patternReader && ["-e", "--regexp", "--expression"].includes(flag)) {
        pattern = true;
        if (attached === void 0) i += 1;
      } else if (patternReader && ["-f", "--file"].includes(flag)) {
        paths.push(value);
        pattern = true;
        if (attached === void 0) i += 1;
      } else if (["-g", "--glob", "--iglob", "--exclude", "--include"].includes(flag)) {
        if (flag === "--exclude") excluded ||= value === ".env*";
        else {
          if (!value.startsWith("!")) {
            paths.push(value);
            hidden = true;
            excluded = false;
          }
          if (value === "!.env*") excluded = true;
        }
        if (attached === void 0) i += 1;
      } else if (command === "rg" && (flag === "--hidden" || /^-[^-]*u/.test(flag))) {
        unrestricted += [...flag].filter((letter) => letter === "u").length;
        hidden ||= flag === "--hidden" || unrestricted >= 2;
      } else if (command === "grep" && (flag === "--recursive" || /^-[^-]*[rR]/.test(flag) || ["-d", "--directories"].includes(flag) && value === "recurse")) {
        hidden = true;
        if (flag === "-d" || flag === "--directories" && attached === void 0) i += 1;
      } else if (VALUE_OPTIONS[command]?.includes(flag)) {
        if (attached === void 0) i += 1;
      } else if (patternReader && /^-(?:e|f|g).+/.test(flag)) {
        const value2 = flag.slice(2);
        if (flag[1] === "f") {
          paths.push(value2);
          pattern = true;
        }
        if (flag[1] === "e") pattern = true;
        if (flag[1] === "g") {
          if (!value2.startsWith("!")) {
            paths.push(value2);
            hidden = true;
            excluded = false;
          }
          if (value2 === "!.env*") excluded = true;
        }
      }
      continue;
    }
    if (!pattern) {
      pattern = true;
      continue;
    }
    if (arg !== "-") {
      paths.push(arg);
      searchPaths.push(arg);
    }
  }
  const unsafeSearch = hidden && !excluded || followsLinks;
  return { paths, unsafeSearch, searchPaths: unsafeSearch ? searchPaths.length ? searchPaths : ["."] : [] };
}
function shellReadTargets(command) {
  const paths = [];
  const searchPaths = [];
  let unsafeSearch = false;
  let segment = [];
  const inspect = () => {
    const name = basename3(segment[0] ?? "");
    if (READERS.has(name)) {
      const read = readArguments(name, segment.slice(1));
      paths.push(...read.paths);
      searchPaths.push(...read.searchPaths);
      unsafeSearch ||= read.unsafeSearch;
    }
    segment = [];
  };
  const tokens = words(command);
  for (let i = 0; i < tokens.length; i += 1) {
    const word = tokens[i];
    if (word === void 0) continue;
    const token = word.value;
    if (!word.control) {
      segment.push(token);
      continue;
    }
    if (/^[;|&]+$|^\n$/.test(token)) {
      inspect();
      continue;
    }
    if (token === "<") {
      paths.push(tokens[i + 1]?.value ?? "");
      i += 1;
      continue;
    }
    if (/^[<>]+$/.test(token)) {
      i += 1;
      continue;
    }
    segment.push(token);
  }
  inspect();
  return { paths, unsafeSearch, searchPaths };
}

import { resolve as resolve2 } from "node:path";
var MAX_FIELD_BYTES = 1024 * 1024;
function record(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : void 0;
}
function safeString(value, label, limit = MAX_FIELD_BYTES) {
  if (typeof value !== "string") return "";
  if (value.includes("\0") || Buffer.byteLength(value) > limit) {
    throw new Error(`unsafe hook input: ${label}`);
  }
  return value;
}
var SHELLS = /^(?:.*\/)?(?:sh|bash|zsh|dash|ksh)$/;
var quoted = (parts) => parts.map((part) => `'${part.replaceAll("'", "'\\''")}'`).join(" ");
function shellScript(parts) {
  if (!SHELLS.test(parts[0] ?? "")) return void 0;
  let index = 1;
  let command = false;
  for (; index < parts.length; index += 1) {
    const part = parts[index] ?? "";
    if (part === "--") {
      index += 1;
      break;
    }
    if (!part.startsWith("-")) break;
    if (/^-[a-z]*c[a-z]*$/.test(part)) command = true;
  }
  const script = parts[index];
  if (!command || script === void 0) return void 0;
  const operands = parts.slice(index + 1);
  return operands.length === 0 ? script : `${script}
cat ${quoted(operands)}`;
}
function commandText(value) {
  if (Array.isArray(value)) {
    const parts = value.map((part) => safeString(part, "command"));
    return shellScript(parts) ?? quoted(parts);
  }
  return safeString(value, "command");
}
function editsText(value, limit) {
  if (!Array.isArray(value)) return void 0;
  return value.map((edit) => safeString(record(edit)?.["new_string"], "edit content", limit)).join("\n");
}
function patchText(input) {
  const candidates = [
    input["patch"],
    input["input"],
    input["content"],
    input["command"]
  ];
  return candidates.map((value) => Array.isArray(value) ? value.map((part) => safeString(part, "patch")).join("\n") : safeString(value, "patch")).filter((value) => value.includes("*** Begin Patch")).join("\n");
}
function parsePatchEdits(patch) {
  const edits = [];
  let path = "";
  let added = "";
  let deleting = false;
  const emit2 = () => {
    if (path !== "") edits.push({
      path,
      addedContent: added,
      ...deleting ? { operation: "delete" } : {}
    });
  };
  for (const line of patch.split(/\r?\n/)) {
    const section = line.match(/^\*\*\* (Add|Update|Delete) File: (.+)$/);
    if (section !== null) {
      emit2();
      path = safeString(section[2] ?? "", "patch path");
      added = "";
      deleting = section[1] === "Delete";
      continue;
    }
    if (path !== "" && line.startsWith("+") && !line.startsWith("+++")) {
      added += `${line.slice(1)}
`;
    }
  }
  emit2();
  return edits;
}
function normalizeToolCall(value, contentLimit = MAX_FIELD_BYTES) {
  const raw = record(value);
  if (raw === void 0) throw new Error("invalid hook input: expected object");
  const input = record(raw["tool_input"]) ?? {};
  const tool = safeString(raw["tool_name"], "tool_name");
  const command = commandText(input["command"] ?? input["cmd"]);
  const file = safeString(input["file_path"] ?? input["path"], "file_path");
  let edits;
  if (file !== "") {
    edits = [{
      path: file,
      addedContent: editsText(input["edits"], contentLimit) ?? safeString(input["content"] ?? input["new_string"], "edit content", contentLimit)
    }];
  } else {
    edits = parsePatchEdits(patchText(input));
  }
  const shellTargets = shellWriteTargets(command).filter((path) => !edits.some((edit) => edit.path === path)).map((path) => ({ path, addedContent: "" }));
  return { tool, command, edits: [...edits, ...shellTargets] };
}
function normalizeReadCall(value, root) {
  const raw = record(value) ?? {};
  const input = record(raw["tool_input"]) ?? {};
  const tool = safeString(raw["tool_name"], "tool_name");
  const cwd = resolve2(
    root,
    safeString(raw["cwd"], "cwd") || root,
    safeString(input["workdir"] ?? input["cwd"], "workdir") || "."
  );
  if (isShellTool(tool)) {
    return { ...shellReadTargets(commandText(input["command"] ?? input["cmd"])), cwd };
  }
  const paths = [];
  let unsafeSearch = false;
  if (["Read", "read_file", "Grep"].includes(tool)) {
    const path = safeString(input["file_path"] ?? input["path"], "read path");
    if (path !== "") paths.push(path);
    if (tool === "Grep") {
      const glob = safeString(input["glob"], "read glob");
      if (glob !== "" && !glob.startsWith("!")) {
        paths.push(glob);
        unsafeSearch = true;
      }
    }
  }
  return { paths, unsafeSearch, searchPaths: unsafeSearch ? [paths[0] ?? "."] : [], cwd };
}

import { realpathSync as realpathSync2, statSync } from "node:fs";
import { basename as basename4, resolve as resolve3 } from "node:path";

var PROJECT_DOCTRINE_PATH = ".void/PROJECT-DOCTRINE.md";
var CO_OWNED_FILES = [
  ".gitignore",
  ".void/config.json",
  PROJECT_DOCTRINE_PATH,
  ".claude/settings.json",
  "CLAUDE.md",
  "AGENTS.md"
];
var CO_OWNED = new Set(CO_OWNED_FILES);

function secretTarget(path) {
  return isSecretEnvironment(path) || /^\.env[^/]*[*?{[]/i.test(basename4(path.replaceAll("\\", "/")));
}
function regularFile(path, cwd) {
  try {
    return statSync(resolve3(cwd, path)).isFile();
  } catch {
    return false;
  }
}
function secretRead(reads, cwd) {
  if (reads.paths.length + reads.searchPaths.length > 128) {
    return block("SECRET_READ_SCOPE", "too many read targets to check; split the operation", []);
  }
  for (const path of reads.paths) {
    let physical = path;
    try {
      physical = realpathSync2(resolve3(cwd, path));
    } catch {
    }
    if (secretTarget(path) || secretTarget(physical)) {
      return block(
        "SECRET_FILE_READ",
        "refusing to read a secret environment file; use a safe example or non-sensitive metadata",
        []
      );
    }
  }
  return reads.unsafeSearch && !reads.searchPaths.every((path) => regularFile(path, cwd)) ? block(
    "SECRET_READ_SCOPE",
    "search can include secret environment files; use explicit files or exclude .env* from traversal",
    []
  ) : allow();
}

var FILE_WRITE_TOOLS = /* @__PURE__ */ new Set(["Edit", "MultiEdit", "Write", "apply_patch"]);
function judgeSecretCall(rawInput, root) {
  const reads = normalizeReadCall(rawInput, root);
  const read = secretRead(reads, reads.cwd);
  if (!read.allow) return read;
  const call = normalizeToolCall(rawInput);
  const shell = isShellTool(call.tool);
  if (!shell && !FILE_WRITE_TOOLS.has(call.tool)) return allow();
  const shellTargets = shell ? shellWriteTargets(call.command) : [];
  for (const edit of call.edits) {
    const reason = secretPathReason(edit.path, shellTargets.includes(edit.path));
    if (reason !== void 0) {
      return block("SECRET_FILE_WRITE", `refusing to write ${edit.path}`, [`${edit.path}: ${reason}`]);
    }
  }
  return secretContent(call.edits);
}
function secretGuardOutput(verdict, agentRuntime2) {
  if (verdict.allow) return void 0;
  const evidence = verdict.evidence.map((item) => `
- ${item}`).join("");
  return refusal(agentRuntime2, `${verdict.code}: ${verdict.message} (doctrine: void-security)${evidence}
`);
}

var last = process.argv.at(-1);
var agentRuntime = last === "claude" || last === "codex" ? last : "unknown";
async function readStdin() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    const bytes = Buffer.from(chunk);
    size += bytes.byteLength;
    if (size > MAX_HOOK_INPUT_BYTES) throw new Error("HOOK_INPUT_TOO_LARGE");
    chunks.push(bytes);
  }
  return Buffer.concat(chunks);
}
function emit(output) {
  if (output.stderr !== "") process.stderr.write(output.stderr);
  if (output.stdout !== "") process.stdout.write(output.stdout);
  process.exitCode = output.exitCode;
}
try {
  const verdict = judgeSecretCall(parseHookPayload(await readStdin()), discoverProjectRoot(process.cwd()));
  const output = secretGuardOutput(verdict, agentRuntime);
  if (output !== void 0) emit(output);
} catch (error) {
  const message = error instanceof Error ? error.message : "";
  const code = error instanceof SyntaxError ? "INVALID_JSON" : /^[A-Z][A-Z_]+(?::|$)/.test(message) ? message.split(":")[0] : "INVALID_INPUT";
  emit(refusal(agentRuntime, `SECRET_GUARD_FAILED: ${code}
`));
}
