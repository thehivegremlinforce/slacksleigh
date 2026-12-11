import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import leaderboardFunction from '../../api/leaderboard';
import { handleLeaderboardRequest, type ScoreStore } from './handleLeaderboard';
import { addEntry, REDIS_KEY, sanitizeScore, type LeaderboardEntry } from '../shared/leaderboard';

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

beforeEach(() => {
  for (const key of [
    'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN',
    'SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY',
  ]) {
    vi.stubEnv(key, undefined);
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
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

  it('serves the Vercel function with an explicit unconfigured response before Redis is linked', async () => {
    const response = await leaderboardFunction.fetch(new Request('https://slacksleigh.vercel.app/api/leaderboard'));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'unconfigured', entries: [] });
  });

  it('stores scores in Supabase and returns the ranked board', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co/');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key');
    vi.stubEnv('KV_REST_API_URL', 'https://redis.example');
    vi.stubEnv('KV_REST_API_TOKEN', 'redis-token');
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      expect(init?.headers).toMatchObject({ apikey: 'service-key', Authorization: 'Bearer service-key' });
      if (init?.method === 'POST') {
        expect(JSON.parse(String(init.body))).toMatchObject({ name: 'Sam', score: 120, apps: ['vercel'] });
        return new Response(null, { status: 201 });
      }
      return Response.json([
        { name: 'Sam', score: 120, length: 6, apps: ['vercel'], played_at: '2026-12-11T00:00:00.000Z' },
      ]);
    }));

    const route = 'https://slacksleigh.vercel.app/api/leaderboard';
    const posted = await leaderboardFunction.fetch(new Request(route, {
      method: 'POST',
      body: JSON.stringify({ name: 'Sam', score: 120, length: 6, apps: ['vercel'] }),
    }));
    expect(posted.status).toBe(200);
    expect(await posted.json()).toMatchObject({
      source: 'supabase',
      entries: [{ name: 'Sam', score: 120, apps: ['vercel'], date: '2026-12-11T00:00:00.000Z' }],
    });
    expect(calls.some((call) => call.startsWith('https://redis.example'))).toBe(false);
    expect(calls[0]).toContain('/rest/v1/scores');
  });

  it.each([
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
  ])('persists shared scores using %s and retries a concurrent write', async (urlKey, tokenKey) => {
    vi.stubEnv(urlKey, 'https://redis.example/');
    vi.stubEnv(tokenKey, 'test-token');
    let raw: string | null = null;
    let concurrentWrite = true;
    const otherEntry = { name: 'Ada', score: 100, length: 5, apps: [], date: '2026-12-01T00:00:00.000Z' };
    const redis = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe('https://redis.example');
      expect(init.headers).toMatchObject({ Authorization: 'Bearer test-token' });
      const command = JSON.parse(String(init.body)) as unknown[];
      if (command[0] === 'GET') {
        expect(command).toEqual(['GET', REDIS_KEY]);
        return Response.json({ result: raw });
      }
      expect(command.slice(2, 4)).toEqual([1, REDIS_KEY]);
      expect(command[0]).toBe('EVAL');
      if (concurrentWrite) {
        expect(command.slice(4, 6)).toEqual(['missing', '']);
        raw = JSON.stringify([otherEntry]);
        concurrentWrite = false;
        return Response.json({ result: 0 });
      }
      expect(command.slice(4, 6)).toEqual(['present', raw]);
      raw = String(command[6]);
      return Response.json({ result: 1 });
    });
    vi.stubGlobal('fetch', redis);
    const route = 'https://slacksleigh.vercel.app/api/leaderboard';
    const post = await leaderboardFunction.fetch(new Request(route, {
      method: 'POST',
      body: JSON.stringify({ name: 'Sam', score: 120, length: 6, apps: ['vercel'] }),
    }));
    expect(post.status).toBe(200);
    expect(redis).toHaveBeenCalledTimes(4);
    const listed = await leaderboardFunction.fetch(new Request(route));
    expect(await listed.json()).toEqual({
      source: 'upstash',
      entries: [expect.objectContaining({ name: 'Sam', score: 120, apps: ['vercel'] }), otherEntry],
    });
  });
});
