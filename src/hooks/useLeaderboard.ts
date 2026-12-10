import { useCallback, useEffect, useState } from 'react';
import {
  addEntry,
  LOCAL_BOARD_KEY,
  sanitizeScore,
  type LeaderboardEntry,
  type ScoreInput,
} from '../shared/leaderboard';

interface BoardResponse {
  entries?: LeaderboardEntry[];
  message?: string;
}

function readLocal(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocal(entries: LeaderboardEntry[]) {
  localStorage.setItem(LOCAL_BOARD_KEY, JSON.stringify(entries));
}

export function useLeaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [source, setSource] = useState<'remote' | 'local'>('local');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/leaderboard');
      if (!response.ok) throw new Error('unavailable');
      const data = (await response.json()) as BoardResponse;
      setEntries(data.entries ?? []);
      setSource('remote');
    } catch {
      setEntries(readLocal());
      setSource('local');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => {
      void load();
    }, 30000);
    return () => window.clearInterval(interval);
  }, [load]);

  const addScore = useCallback(async (input: ScoreInput) => {
    const entry = sanitizeScore(input);
    if (!entry) return 'Score could not be posted.';

    try {
      const response = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error('unavailable');
      const data = (await response.json()) as BoardResponse;
      setEntries(data.entries ?? []);
      setSource('remote');
      return data.message ?? 'Posted to Top threads.';
    } catch {
      const next = addEntry(readLocal(), entry);
      writeLocal(next);
      setEntries(next);
      setSource('local');
      return 'Saved on this device.';
    }
  }, []);

  return { entries, source, loading, addScore };
}
