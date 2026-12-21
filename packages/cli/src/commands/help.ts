import { COMMAND_CATALOG } from '../lib/command-catalog.js';
import { PRODUCT_COMMAND, PRODUCT_IDENTITY } from '@voidcorp/hook-runner';
// `void-machine help` / no-args — the command reference, rendered through the
// shared render layer so the front door wears the same "void" identity as every
// other command (a plain template string used to read as an afterthought).

import { CORE_PLUGIN_NAME, MARKETPLACE_REPO } from '../lib/marketplace.js';
import { blank, brand, c, glyph, heading, termWidth } from '../lib/render.js';

const write = (s: string): void => void process.stdout.write(s);

/** Sign-post column: the command signature is padded to this before its description. */
const SIG = 26;

/** One command row: `  <sig>   <description…>` with the description wrapped + hanging-indented. */
function cmd(sig: string, desc: string): void {
  const width = Math.min(termWidth(), 88);
  const descCol = Math.max(30, width - SIG - 2);
  const words = desc.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    if (cur !== '' && `${cur} ${word}`.length > descCol) {
      lines.push(cur);
      cur = word;
    } else {
      cur = cur === '' ? word : `${cur} ${word}`;
    }
  }
  if (cur !== '') lines.push(cur);

  if (sig.length <= SIG - 2) {
    write(`  ${c.accent2(sig.padEnd(SIG - 2))}  ${c.muted(lines[0] ?? '')}\n`);
  } else {
    // Long signature: put it on its own line, description starts under the column.
    write(`  ${c.accent2(sig)}\n  ${' '.repeat(SIG)}${c.muted(lines[0] ?? '')}\n`);
  }
  for (const l of lines.slice(1)) write(`  ${' '.repeat(SIG)}${c.muted(l)}\n`);
}

/** One plugin row: `  <name>   <description>`. */
function plugin(name: string, desc: string): void {
  write(`  ${c.accent2(name.padEnd(SIG - 2))}  ${c.muted(desc)}\n`);
}

/** One example row: `  <command>   # comment`. */
function example(command: string, note: string): void {
  write(`  ${command.padEnd(50)}${c.muted(`# ${note}`)}\n`);
}

export function printHelp(): void {
  blank();
  write(`  ${c.accent(glyph.arrow)} ${brand(PRODUCT_COMMAND)}  ${c.muted('— a development-doctrine OS for coding agents')}\n`);
  write(`  ${c.muted(glyph.dash.repeat(Math.min(termWidth(), 88) - 2))}\n`);
  write(`  ${c.muted('Public & MIT. Install free, account-free — no account, no key:')}\n`);
  const npx = `npx ${PRODUCT_IDENTITY.packageName}`;
  write(`  ${c.accent2(`${npx} init`)}    ${c.muted('# wire the current project')}\n`);
  write(`  ${c.accent2(`${npx} status`)}  ${c.muted('# deterministic, offline health')}\n`);
  write(`  ${c.muted('on pnpm? use')} ${c.muted(`pnpm dlx ${PRODUCT_IDENTITY.packageName} …`)} ${c.muted('to silence npm config warnings.')}\n`);

  heading('Commands');
  for (const command of Object.values(COMMAND_CATALOG)) {
    for (const row of command.help) cmd(row.signature, row.description);
  }

  heading('Catalogue');
  plugin(CORE_PLUGIN_NAME, 'every craftsman skill, installed in every project');

  heading('Examples');
  example(`${PRODUCT_COMMAND} init`, 'auto-detects runtimes, installs the whole catalogue');
  example(`${PRODUCT_COMMAND} init --no-interactive`, 'script-friendly');
  example(`${PRODUCT_COMMAND} init --runtime codex`, 'Codex-only: wire its safety floor');
  example(`${PRODUCT_COMMAND} init --marketplace`, 'explicit opt-in to the secondary Claude marketplace');
  example(`${PRODUCT_COMMAND} runtime add codex`, 'add Codex to a Claude project, later');
  example(`${PRODUCT_COMMAND} status`, 'offline project health');
  example(`${PRODUCT_COMMAND} autopilot status`, 'where the cluster in flight stands');
  example(`${PRODUCT_COMMAND} autopilot abort`, 'give the cluster back, losing no commit');
  example(`${PRODUCT_COMMAND} update --dry-run`, 'preview version + floor drift');
  example(`${PRODUCT_COMMAND} mission start --title "Ship feature"`, 'start a local team-mode evidence ledger');
  example(`${PRODUCT_COMMAND} mission resume --id mis_<id>`, 'resume from receipts without replaying proven effects');
  example(`${PRODUCT_COMMAND} mission plan --ticket ticket.md --json`, 'compile risk, applicability, and DAG');

  blank();
  write(`  ${c.muted('Marketplace skills load as')} ${c.accent('/harness:<name>')}${c.muted('.')}\n`);
  write(`  ${c.muted('Marketplace (optional):')} ${c.muted(`github.com/${MARKETPLACE_REPO}`)}\n`);
  blank();
}
