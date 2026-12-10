import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';
import { handleLeaderboardRequest, type ScoreStore } from './src/server/handleLeaderboard';
import type { LeaderboardEntry } from './src/shared/leaderboard';

function fileStore(): ScoreStore {
  const file = path.join(process.cwd(), '.data', 'leaderboard.json');
  return {
    async read() {
      try {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
        return Array.isArray(parsed) ? (parsed as LeaderboardEntry[]) : [];
      } catch {
        return [];
      }
    },
    async write(entries) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(entries, null, 2));
    },
  };
}

function leaderboardDevPlugin(): Plugin {
  const store = fileStore();
  return {
    name: 'slack-snake-leaderboard',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith('/api/leaderboard')) {
          next();
          return;
        }

        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(Buffer.from(chunk));
        const body = Buffer.concat(chunks).toString('utf8');
        const method = req.method ?? 'GET';
        const request = new Request(`http://localhost${url}`, {
          method,
          headers: { 'content-type': String(req.headers['content-type'] ?? '') },
          body: method === 'GET' || method === 'HEAD' ? undefined : body,
        });
        const response = await handleLeaderboardRequest(request, store);
        res.statusCode = response.status;
        response.headers.forEach((value, key) => {
          res.setHeader(key, value);
        });
        res.end(Buffer.from(await response.arrayBuffer()));
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), leaderboardDevPlugin()],
  test: {
    environment: 'jsdom',
  },
});
