import { describe, expect, it } from 'vitest';
import {
  citedHooks,
  citedPackages,
  unresolvedPackages,
  wiredHooks,
} from '../../scripts/check-skill-references.mjs';

// A skill that names a hook or a package teaches the agent to rely on it. When
// the name resolves to nothing, the agent trusts a guard that never runs:
// `void-security-guidance` promised `gitleaks-precommit` and `no-eval-fn-grep`,
// `void-typescript-strict` imported `@voidcorp/core/branded`, and none of them
// existed. These checks make such a promise fail the build instead.
describe('citedHooks', () => {
  it('reads a backticked hook name', () => {
    expect(citedHooks('The companion hook `no-eval-fn-grep` blocks eval.')).toEqual(['no-eval-fn-grep']);
  });

  it('reads a bare hook name on a line that speaks of hooks', () => {
    expect(citedHooks('Companion hooks: gitleaks-precommit, large-cl-grep.')).toEqual([
      'gitleaks-precommit',
      'large-cl-grep',
    ]);
  });

  it('reads every hook suffix this harness has used', () => {
    expect(citedHooks('Hooks: `migration-pr-template`, `tsc-noemit-precommit`, `viewport-screenshot-gate`.')).toEqual([
      'migration-pr-template',
      'tsc-noemit-precommit',
      'viewport-screenshot-gate',
    ]);
  });

  it('reads a backticked script name without its extension', () => {
    expect(citedHooks('Run `migration-lint.sh` before pushing.')).toEqual(['migration-lint']);
  });

  // Prose such as "a human-gate flag" uses the same suffixes without naming a hook.
  it('ignores a bare suffixed word on a line that does not speak of hooks', () => {
    expect(citedHooks('Each ticket carries a human-gate flag.')).toEqual([]);
  });
});

describe('wiredHooks', () => {
  it('collects the scripts that plugin manifests actually run', () => {
    const manifest = {
      hooks: {
        PreToolUse: [
          {
            matcher: 'Edit|Write',
            hooks: [
              { type: 'command', command: '${CLAUDE_PLUGIN_ROOT}/hooks/no-process-env-in-app.sh' },
              { type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/hooks/_void-hook.mjs" enforce secret-content claude' },
            ],
          },
        ],
      },
    };
    expect(wiredHooks([manifest])).toEqual(new Set(['_void-hook', 'no-process-env-in-app']));
  });

  it('treats a manifest without hooks as wiring nothing', () => {
    expect(wiredHooks([{ name: 'pack' }])).toEqual(new Set());
  });
});

describe('citedPackages', () => {
  it('reads package specifiers with and without a subpath', () => {
    expect(
      citedPackages("import { ok } from '@voidcorp/pack-monorepo/result'; see `@voidcorp/make-pdf`."),
    ).toEqual(['@voidcorp/make-pdf', '@voidcorp/pack-monorepo/result']);
  });
});

describe('unresolvedPackages', () => {
  const packages = new Map([
    ['@voidcorp/pack-monorepo', ['.', './result', './tsconfig.strict.json', './claude/*']],
    ['@voidcorp/make-pdf', []],
  ]);

  it('accepts a package and the subpaths it exports', () => {
    expect(
      unresolvedPackages(
        ['@voidcorp/pack-monorepo', '@voidcorp/pack-monorepo/result', '@voidcorp/make-pdf'],
        packages,
      ),
    ).toEqual([]);
  });

  it('accepts a subpath matched by a wildcard export', () => {
    expect(unresolvedPackages(['@voidcorp/pack-monorepo/claude/modules'], packages)).toEqual([]);
  });

  it('rejects a package the workspace does not contain', () => {
    expect(unresolvedPackages(['@voidcorp/core/branded'], packages)).toEqual(['@voidcorp/core/branded']);
  });

  it('rejects a subpath the package does not export', () => {
    expect(unresolvedPackages(['@voidcorp/pack-monorepo/branded'], packages)).toEqual([
      '@voidcorp/pack-monorepo/branded',
    ]);
  });
});
