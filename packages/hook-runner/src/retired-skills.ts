// Historical skill names used by the source reference checker.
// Replacements resolve to shipped skills; undefined records a removal without
// a replacement. The register does not infer invocation, usage health or file
// ownership. An external provider may legitimately reuse a historical bare name.

/** Retired skill name -> the skill that carries its work now, if any. */
export const RETIRED_SKILLS: Readonly<Record<string, string | undefined>> = {
  'accessibility-first': 'void-accessibility',
  'adr-workflow': 'void-decide',
  'autonomous-backlog-loop': 'void-autopilot',
  'backlog-autopilot': 'void-autopilot',
  'backlog-batch': 'void-autopilot',
  brainstorming: 'void-brainstorm',
  'capture-rule': 'void-learn',
  'claude-md-authoring': 'void-claude-md',
  compounding: 'void-learn',
  'context-management': 'void-checkpoint',
  'harness-evolution': 'void-learn',
  'learning-capture': 'void-learn',
  'migrations-safety': 'void-migrations',
  refactoring: 'void-refactor',
  'session-handoff': 'void-checkpoint',
  'systematic-debugging': 'void-debug',
  'ticket-runner': 'void-implement',
  'ticket-writer': 'void-ticket',
  'verification-before-completion': 'void-verify',
  'void-backlog-loop': 'void-autopilot',
  'void-feedback': 'void-learn',
  'void-graph': undefined,
  'void-audit': undefined,
  'writing-plans': 'void-plan',

  // Every skill this harness ships gained the `void-` prefix. A project installed
  // before that carries journals full of the bare names, and someone who learnt
  // `/tdd` will type it again: both must land on an answer rather than on silence.
  accessibility: 'void-accessibility',
  'accessibility-check': 'void-accessibility',
  'void-accessibility-check': 'void-accessibility',
  'api-and-interface-design': 'void-api-and-interface-design',
  'async-safety': 'void-async-safety',
  autopilot: 'void-autopilot',
  'background-job-pattern': 'void-async-safety',
  'void-background-job-pattern': 'void-async-safety',
  brainstorm: 'void-brainstorm',
  'cache-component-pattern': 'void-cache-component-pattern',
  checkpoint: 'void-checkpoint',
  'claude-md': 'void-claude-md',
  'client-vs-server-component': 'void-client-vs-server-component',
  'code-review': 'void-code-review',
  'commit-discipline': 'void-implement',
  'void-commit-discipline': 'void-implement',
  context: 'void-checkpoint',
  'void-context': 'void-checkpoint',
  debug: 'void-debug',
  decide: 'void-decide',
  'dependency-direction': 'void-dependency-direction',
  'devex-audit': 'void-devex-audit',
  'domain-driven-design': 'void-domain-driven-design',
  'drizzle-migration-safe': 'void-migrations',
  'void-drizzle-migration-safe': 'void-migrations',
  'eas-build-profile': 'void-eas-build-profile',
  'env-validation': 'void-env-validation',
  'expo-config-plugins': 'void-expo-config-plugins',
  'expo-router-pattern': 'void-expo-router-pattern',
  'form-pattern': 'void-form-pattern',
  'frontend-design': 'void-frontend-design',
  functional: 'void-functional',
  'hexagonal-architecture': 'void-hexagonal-architecture',
  implement: 'void-implement',
  'install-prompt-ux': 'void-install-prompt-ux',
  'instrumentation-setup': 'void-instrumentation-setup',
  learn: 'void-learn',
  'llm-cost-discipline': 'void-llm-cost-discipline',
  'loading-error-boundaries': 'void-loading-error-boundaries',
  'make-pdf': 'void-make-pdf',
  'manifest-checklist': 'void-manifest-checklist',
  merge: 'void-merge',
  migrations: 'void-migrations',
  observability: 'void-observability',
  'offline-first-mutation': 'void-offline-first-mutation',
  'ota-update-strategy': 'void-ota-update-strategy',
  'package-extraction': 'void-package-extraction',
  'parallel-routes-slots': 'void-parallel-routes-slots',
  plan: 'void-plan',
  'plan-review': 'void-plan-review',
  qa: 'void-qa',
  'rate-limit-strategy': 'void-rate-limit-strategy',
  refactor: 'void-refactor',
  retrospective: 'void-retrospective',
  'route-group-decision': 'void-route-group-decision',
  // Historical Void alias only; external Cloudflare security-audit is not ours.
  'security-audit': 'void-security',
  'void-security-audit': 'void-security',
  'security-guidance': 'void-security',
  'void-security-guidance': 'void-security',
  'server-action': 'void-server-action',
  'service-package': 'void-package-extraction',
  'void-service-package': 'void-package-extraction',
  'service-worker-strategy': 'void-service-worker-strategy',
  'source-driven-development': 'void-source-driven-development',
  'state-architecture': 'void-state-architecture',
  tdd: 'void-tdd',
  testing: 'void-testing',
  'testing-server-modules': 'void-testing-server-modules',
  ticket: 'void-ticket',
  'turbo-pipeline-tuning': 'void-turbo-pipeline-tuning',
  'typescript-strict': 'void-functional',
  'void-typescript-strict': 'void-functional',
  'ui-review': 'void-ui-review',
  verify: 'void-verify',
  'webhook-handler-pattern': 'void-async-safety',
  'void-webhook-handler-pattern': 'void-async-safety',
};

/**
 * Whether this name appears in Void history, not who owns a current installation.
 *
 * `Object.hasOwn` rather than a truthiness check: an entry whose replacement is
 * `undefined` still says the name was ours, and losing that would put a skill we
 * retired without successor back among the names we refuse to judge.
 */
export function wasEverOurs(name: string): boolean {
  return Object.hasOwn(RETIRED_SKILLS, name);
}
