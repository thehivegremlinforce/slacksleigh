import {
  addEntry,
  REDIS_KEY,
  sanitizeScore,
  SUBMIT_MESSAGE,
  type LeaderboardEntry,
} from '../shared/leaderboard.js';

export interface ScoreStore {
  read: () => Promise<LeaderboardEntry[]>;
  write: (entries: LeaderboardEntry[]) => Promise<void>;
}

interface UpstashConfig {
  url: string;
  token: string;
}

interface SupabaseConfig {
  url: string;
  key: string;
}

// Only replace the board if no other submission changed it since we read it.
const SAVE_IF_UNCHANGED = `
local current = redis.call('GET', KEYS[1])
if current == false and ARGV[1] == 'missing' or current == ARGV[2] then
  redis.call('SET', KEYS[1], ARGV[3])
  return 1
end
return 0
`;

function envValue(name: string): string {
  const runtime = globalThis as typeof globalThis & {
    process?: { env?: Record<string, string | undefined> };
  };
  return runtime.process?.env?.[name] ?? '';
}

function supabaseConfig(): SupabaseConfig | null {
  const url = (envValue('SUPABASE_URL') || envValue('NEXT_PUBLIC_SUPABASE_URL')).trim().replace(/\/+$/, '');
  const key = (envValue('SUPABASE_SERVICE_ROLE_KEY') || envValue('SUPABASE_SECRET_KEY')).trim();
  if (!url || !key) return null;
  return { url, key };
}

function upstashConfig(): UpstashConfig | null {
  for (const [urlKey, tokenKey] of [
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
  ]) {
    const url = envValue(urlKey).trim().replace(/\/+$/, '');
    const token = envValue(tokenKey).trim();
    if (url && token) return { url, token };
  }
  return null;
}

async function upstash(config: UpstashConfig, command: (string | number)[]): Promise<unknown> {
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
  const payload = await response.json() as { result?: unknown; error?: string };
  if (payload.error || payload.result === undefined) throw new Error('Upstash command failed');
  return payload.result;
}

async function readUpstash(config: UpstashConfig) {
  const raw = await upstash(config, ['GET', REDIS_KEY]);
  if (raw === null) return { raw, entries: [] as LeaderboardEntry[] };
  if (typeof raw !== 'string') throw new Error('Unexpected leaderboard value');
  const entries = JSON.parse(raw) as unknown;
  if (!Array.isArray(entries)) throw new Error('Unexpected leaderboard value');
  return { raw, entries: entries as LeaderboardEntry[] };
}

function scoreFromRow(row: unknown): LeaderboardEntry | null {
  if (!row || typeof row !== 'object') return null;
  const raw = row as Record<string, unknown>;
  if (typeof raw.name !== 'string' || typeof raw.score !== 'number' || typeof raw.length !== 'number') return null;
  if (typeof raw.played_at !== 'string') return null;
  const apps = Array.isArray(raw.apps) ? raw.apps.filter((app): app is string => typeof app === 'string') : [];
  return { name: raw.name, score: raw.score, length: raw.length, apps, date: raw.played_at };
}

async function supabaseRequest(config: SupabaseConfig, path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${config.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) throw new Error(`Supabase ${response.status}`);
  return response;
}

async function readSupabase(config: SupabaseConfig): Promise<LeaderboardEntry[]> {
  const response = await supabaseRequest(
    config,
    'scores?select=name,score,length,apps,played_at&order=score.desc,length.desc,played_at.asc&limit=10',
  );
  const rows = await response.json() as unknown;
  if (!Array.isArray(rows)) throw new Error('Unexpected leaderboard value');
  return rows.flatMap((row) => {
    const entry = scoreFromRow(row);
    return entry ? [entry] : [];
  });
}

async function postSupabase(config: SupabaseConfig, entry: LeaderboardEntry): Promise<LeaderboardEntry[]> {
  await supabaseRequest(config, 'scores', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({
      name: entry.name,
      score: entry.score,
      length: entry.length,
      apps: entry.apps,
      played_at: entry.date,
    }),
  });
  return readSupabase(config);
}

async function postUpstash(config: UpstashConfig, entry: LeaderboardEntry) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { raw, entries } = await readUpstash(config);
    const next = addEntry(entries, entry);
    const result = await upstash(config, [
      'EVAL', SAVE_IF_UNCHANGED, 1, REDIS_KEY, raw === null ? 'missing' : 'present', raw ?? '', JSON.stringify(next),
    ]);
    if (result === 1) return next;
    if (result !== 0) throw new Error('Unexpected Upstash write result');
  }
  return null;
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

export async function handleLeaderboardRequest(request: Request, localStore?: ScoreStore): Promise<Response> {
  try {
    const supabase = supabaseConfig();
    const upstashStore = supabase ? null : upstashConfig();
    if (request.method === 'GET') {
      if (supabase) return json({ entries: await readSupabase(supabase), source: 'supabase' });
      if (upstashStore) return json({ entries: (await readUpstash(upstashStore)).entries, source: 'upstash' });
      if (localStore) return json({ entries: await localStore.read(), source: 'local' });
      return json({ error: 'unconfigured', entries: [] }, 503);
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

      if (supabase) {
        return json({ entries: await postSupabase(supabase, entry), source: 'supabase', message: SUBMIT_MESSAGE });
      }
      if (upstashStore) {
        const entries = await postUpstash(upstashStore, entry);
        if (!entries) return json({ error: 'leaderboard busy' }, 503);
        return json({ entries, source: 'upstash', message: SUBMIT_MESSAGE });
      }
      if (localStore) {
        const entries = addEntry(await localStore.read(), entry);
        await localStore.write(entries);
        return json({ entries, source: 'local', message: SUBMIT_MESSAGE });
      }
      return json({ error: 'unconfigured', entries: [] }, 503);
    }

    return json({ error: 'method not allowed' }, 405);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'leaderboard failed';
    return json({ error: message }, 500);
  }
}
