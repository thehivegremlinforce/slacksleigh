import { handleLeaderboardRequest } from '../src/server/handleLeaderboard';

export default function handler(request: Request): Promise<Response> {
  return handleLeaderboardRequest(request);
}
