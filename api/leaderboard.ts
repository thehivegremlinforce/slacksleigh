import { handleLeaderboardRequest } from '../src/server/handleLeaderboard.js';

export default {
  fetch(request: Request): Promise<Response> {
    return handleLeaderboardRequest(request);
  },
};
