import { afterEach, describe, expect, it } from 'vitest';
import { handleLeaderboardRequest, type ScoreStore } from './handleLeaderboard';
import { addEntry, sanitizeScore, type LeaderboardEntry } from '../shared/leaderboard';

function memoryStore(seed: LeaderboardEntry[] = []): ScoreStore & { entries: LeaderboardEntry[] } {
  const entries = [...seed];
  return {
    entries,
    async read() {
      return [...entries];
    },
    async write(next) {
      entries.splice(0, entries.length, ...next);
    },
  };
}

const runtime = globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
};

afterEach(() => {
  if (runtime.process?.env) {
    delete runtime.process.env.UPSTASH_REDIS_REST_URL;
    delete runtime.process.env.UPSTASH_REDIS_REST_TOKEN;
  }
});

describe('leaderboard', () => {
  it('sanitizes names and drops unknown apps', () => {
    const entry = sanitizeScore(
      {
        name: '  Ada <script>\u0007  ',
        score: 120,
        length: 6,
        apps: ['claude', 'nope', 'claude', 'github', 'listen-labs', 'fin', 'braze', 'cresta', 'deepseek'],
      },
      '2026-12-01T00:00:00.000Z',
    );
    expect(entry).toEqual({
      name: 'Ada script',
      score: 120,
      length: 6,
      apps: ['claude', 'github', 'listen-labs', 'fin', 'braze', 'cresta', 'deepseek'],
      date: '2026-12-01T00:00:00.000Z',
    });
    expect(sanitizeScore({ name: 'Ada', score: 1.5, length: 3, apps: [] })).toBeNull();
    expect(sanitizeScore({ name: 'Ada', score: -1, length: 3, apps: [] })).toBeNull();
  });

  it('keeps the top ten by score', () => {
    const entries = Array.from({ length: 12 }, (_, index) => ({
      name: `P${index}`,
      score: index,
      length: 3,
      apps: [],
      date: `2026-12-01T00:00:${String(index).padStart(2, '0')}.000Z`,
    }));
    const ranked = addEntry(entries.slice(0, 11), entries[11]);
    expect(ranked).toHaveLength(10);
    expect(ranked[0].score).toBe(11);
    expect(ranked[ranked.length - 1]?.score).toBe(2);
  });

  it('posts through the request handler and serves the ranked board', async () => {
    const store = memoryStore();
    const denied = await handleLeaderboardRequest(new Request('http://localhost/api/leaderboard'));
    expect(denied.status).toBe(503);

    const posted = await handleLeaderboardRequest(
      new Request('http://localhost/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Sam', score: 80, length: 5, apps: ['vercel'] }),
      }),
      store,
    );
    expect(posted.status).toBe(200);
    const body = await posted.json() as { entries: LeaderboardEntry[]; message: string };
    expect(body.message).toBe('Posted to Top threads.');
    expect(body.entries[0].name).toBe('Sam');

    const listed = await handleLeaderboardRequest(new Request('http://localhost/api/leaderboard'), store);
    const listedBody = await listed.json() as { entries: LeaderboardEntry[] };
    expect(listedBody.entries).toHaveLength(1);

    const invalid = await handleLeaderboardRequest(
      new Request('http://localhost/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{',
      }),
      store,
    );
    expect(invalid.status).toBe(400);
  });
});
