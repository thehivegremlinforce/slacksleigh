import { APP_IDS } from '../data/apps.js';
import { submitLine } from '../data/deckMessaging.js';

export interface LeaderboardEntry {
  name: string;
  score: number;
  length: number;
  apps: string[];
  date: string;
}

export interface ScoreInput {
  name: string;
  score: number;
  length: number;
  apps: string[];
}

const MAX_NAME = 24;
const MAX_SCORE = 1_000_000;
const MAX_LENGTH = 256;
const MAX_ENTRIES = 10;
const APP_ID_SET = new Set(APP_IDS);

export function sanitizeScore(input: unknown, now = new Date().toISOString()): LeaderboardEntry | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;

  const name = typeof raw.name === 'string'
    ? raw.name.replace(/[\u0000-\u001F\u007F]/g, '').replace(/[<>]/g, '').trim().slice(0, MAX_NAME)
    : '';

  const score = typeof raw.score === 'number' ? raw.score : Number.NaN;
  const length = typeof raw.length === 'number' ? raw.length : Number.NaN;
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return null;
  if (!Number.isInteger(length) || length < 1 || length > MAX_LENGTH) return null;

  const apps = Array.isArray(raw.apps)
    ? raw.apps.filter((app): app is string => typeof app === 'string' && APP_ID_SET.has(app))
    : [];
  const uniqueApps: string[] = [];
  for (const app of apps) {
    if (!uniqueApps.includes(app)) uniqueApps.push(app);
    if (uniqueApps.length === 12) break;
  }

  return {
    name: name || 'Anonymous',
    score,
    length,
    apps: uniqueApps,
    date: now,
  };
}

export function rankEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => b.score - a.score || b.length - a.length || a.date.localeCompare(b.date))
    .slice(0, MAX_ENTRIES);
}

export function addEntry(entries: LeaderboardEntry[], entry: LeaderboardEntry): LeaderboardEntry[] {
  return rankEntries([...entries, entry]);
}

export const SUBMIT_MESSAGE = submitLine();
export const LOCAL_BOARD_KEY = 'slack-snake-top-threads';
export const REDIS_KEY = 'slack-snake:top-threads';
