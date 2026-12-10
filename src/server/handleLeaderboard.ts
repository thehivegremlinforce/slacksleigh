import {
  addEntry,
  REDIS_KEY,
  sanitizeScore,
  SUBMIT_MESSAGE,
  type LeaderboardEntry,
} from '../shared/leaderboard';

export interface ScoreStore {
  read: () => Promise<LeaderboardEntry[]>;
  write: (entries: LeaderboardEntry[]) => Promise<void>;
}

interface UpstashResponse {
  result: string | null;
}

function envValue(name: string): string {
  const runtime = globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  };
  return runtime.process?.env?.[name] ?? '';
}

function upstashConfig(): { url: string; token: string } | null {
  const url = envValue('UPSTASH_REDIS_REST_URL').replace(/\/$/, '');
  const token = envValue('UPSTASH_REDIS_REST_TOKEN');
  if (!url || !token) return null;
  return { url, token };
}

async function upstash(command: (string | number)[]): Promise<UpstashResponse> {
  const config = upstashConfig();
  if (!config) throw new Error('Upstash is not configured');
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!response.ok) {
    throw new Error(`Upstash ${response.status}`);
  }
  return response.json() as Promise<UpstashResponse>;
}

async function readUpstash(): Promise<LeaderboardEntry[]> {
  const payload = await upstash(['GET', REDIS_KEY]);
  if (!payload.result) return [];
  try {
    const parsed = JSON.parse(payload.result) as unknown;
    return Array.isArray(parsed) ? (parsed as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

async function writeUpstash(entries: LeaderboardEntry[]): Promise<void> {
  await upstash(['SET', REDIS_KEY, JSON.stringify(entries)]);
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function readEntries(localStore?: ScoreStore): Promise<{ entries: LeaderboardEntry[]; source: 'upstash' | 'local' } | null> {
  if (upstashConfig()) {
    return { entries: await readUpstash(), source: 'upstash' };
  }
  if (localStore) {
    return { entries: await localStore.read(), source: 'local' };
  }
  return null;
}

export async function handleLeaderboardRequest(request: Request, localStore?: ScoreStore): Promise<Response> {
  try {
    if (request.method === 'GET') {
      const loaded = await readEntries(localStore);
      if (!loaded) return json({ error: 'unconfigured', entries: [] }, 503);
      return json({ entries: loaded.entries, source: loaded.source });
    }

    if (request.method === 'POST') {
      let payload: unknown;
      try {
        payload = await request.json();
      } catch {
        return json({ error: 'invalid json' }, 400);
      }
      const entry = sanitizeScore(payload);
      if (!entry) return json({ error: 'invalid score' }, 400);

      const loaded = await readEntries(localStore);
      if (!loaded) return json({ error: 'unconfigured', entries: [] }, 503);
      const entries = addEntry(loaded.entries, entry);
      if (loaded.source === 'upstash') await writeUpstash(entries);
      else if (localStore) await localStore.write(entries);
      return json({ entries, source: loaded.source, message: SUBMIT_MESSAGE });
    }

    return json({ error: 'method not allowed' }, 405);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'leaderboard failed';
    return json({ error: message }, 500);
  }
}
