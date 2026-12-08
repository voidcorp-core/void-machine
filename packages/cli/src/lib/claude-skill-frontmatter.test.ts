import { describe, expect, it } from 'vitest';
import { claudeExecution, withClaudeExecution } from './claude-skill-frontmatter.js';

describe('claudeExecution', () => {
  it('reads a fork, with its agent when one is named', () => {
    expect(claudeExecution({ claude: { context: 'fork' } })).toEqual({ context: 'fork' });
    expect(claudeExecution({ claude: { context: 'fork', agent: 'Explore' } })).toEqual({ context: 'fork', agent: 'Explore' });
  });

  it('declares nothing for a missing, malformed or non-fork block', () => {
    expect(claudeExecution({})).toBeUndefined();
    expect(claudeExecution({ claude: 'fork' })).toBeUndefined();
    expect(claudeExecution({ claude: { context: 'inline', agent: 'Explore' } })).toBeUndefined();
    expect(claudeExecution({ claude: { agent: 'Explore' } })).toBeUndefined();
    expect(claudeExecution({ claude: { context: 'fork', agent: '' } })).toEqual({ context: 'fork' });
  });
});

describe('withClaudeExecution', () => {
  const skill = '---\nname: void-x\ndescription: y\n---\n\n# body\n---\nnot frontmatter\n';

  it('appends the fields at the end of the leading frontmatter and keeps the body', () => {
    expect(withClaudeExecution(skill, { context: 'fork', agent: 'Explore' })).toBe(
      '---\nname: void-x\ndescription: y\ncontext: fork\nagent: Explore\n---\n\n# body\n---\nnot frontmatter\n',
    );
    expect(withClaudeExecution(skill, { context: 'fork' })).toBe(
      '---\nname: void-x\ndescription: y\ncontext: fork\n---\n\n# body\n---\nnot frontmatter\n',
    );
  });

  it('keeps the line endings of a Windows checkout', () => {
    expect(withClaudeExecution('---\r\nname: void-x\r\n---\r\nbody\r\n', { context: 'fork' })).toBe(
      '---\r\nname: void-x\r\ncontext: fork\r\n---\r\nbody\r\n',
    );
  });

  it('leaves a file without frontmatter unchanged', () => {
    expect(withClaudeExecution('# body only\n', { context: 'fork' })).toBe('# body only\n');
  });
});
