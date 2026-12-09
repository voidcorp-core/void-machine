// Independent acceptance oracle from the approved v9 role inventory.
// Never derive expected names from the shipped catalogue under test.
export const EXPECTED_SPECIALIST_NAMES = [
  'api-integration-engineer',
  'data-migration-engineer',
  'devex-docs-engineer',
  'experience-designer',
  'frontend-engineer',
  'independent-code-reviewer',
  'observability-sre-engineer',
  'performance-engineer',
  'security-engineer',
  'solution-architect',
  'test-qa-engineer',
  'visual-craft-director',
] as const;

export const EXPECTED_SPECIALIST_IDS = EXPECTED_SPECIALIST_NAMES.map(name => `core:${name}`);
export const EXPECTED_AGENT_NAMES = ['doctrine-critic', ...EXPECTED_SPECIALIST_NAMES].sort();
