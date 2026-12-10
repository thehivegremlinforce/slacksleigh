import { describe, expect, it } from 'vitest';
import { AI_APP_IDS, APP_IDS } from './apps';
import { runImpact } from './deckMessaging';

describe('run impact summary', () => {
  it('only tags registered pickups as AI', () => {
    expect([...AI_APP_IDS].filter((id) => !APP_IDS.includes(id))).toEqual([]);
  });

  it('summarizes people, AI, and connected apps for a run', () => {
    const [people, humanAi, aiAi] = runImpact({ teammates: 5, aiAgents: 2, workApps: 1, openedEmail: false });
    expect(people.text).toBe('5 teammates worked in one shared thread, out in the open.');
    expect(humanAi.text).toContain('2 AI agents and models joined with shared context, each working');
    expect(runImpact({ teammates: 1, aiAgents: 1, workApps: 0, openedEmail: false })[1].text)
      .toContain('1 AI agent or model joined with shared context, working within');
    expect(aiAi.text).toContain('3 apps plugged into Slack, where MCP connects agents');
    expect(aiAi.text).toContain('(A2A) are coming soon');
  });

  it('calls out the email detour and an AI-free run', () => {
    const [people, humanAi] = runImpact({ teammates: 1, aiAgents: 0, workApps: 1, openedEmail: true });
    expect(people.text).toBe('1 teammate worked in one shared thread, until email pulled the work out of it.');
    expect(humanAi.text).toMatch(/^No AI joined this run/);
  });
});
