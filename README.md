# Slack Sleigh

Sleigh your work with the multiplayer experience.

In Slack Sleigh: Holiday Edition, Slackbot leads a thread of people through a festive arcade. Collect logos from Slack apps and AI labs to add teammates and earn points.

## Play

- Select **Start run** or press an arrow key or WASD to start and steer.
- On a phone or tablet, steer with the on-screen gamepad or swipe the board. During a run, the screen shows just the score, the board, and the gamepad pinned below it. On a phone in landscape, the gamepad sits beside the board.
- Eat an app to grow the thread. A new app pays a bonus. A different app from the last one builds a streak.
- The sleigh starts slowly and speeds up with each catch from the third catch onward.
- Hit a wall or your own team and the thread collides. Once the snake is 7 pieces long, an email mine appears. Opening it ends the run.
- The daily thread uses the same starting pattern for everyone that day.
- When a run ends, the recap explains what your thread achieved across Human to Human, Human to AI, and AI to AI work. It shows how Slack serves as AI infrastructure, with MCP connecting agents to tools today and A2A handoffs coming soon.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints. `npm test` checks movement, scoring, and the leaderboard. `npm run build` makes the production bundle.

To test on an iPhone or iPad, run `npm run dev -- --host` and open Vite's **Network** URL in Safari on the same Wi-Fi. On a deployed site, open its HTTPS URL directly in Safari instead.

Without Upstash credentials, local dev stores Top threads in `.data/leaderboard.json` through the dev server. If that API is unavailable, the game saves the board in this browser.

## Deploy on Vercel Hobby

1. Import the repo and leave the framework as Vite.
2. Create a free Supabase project and run `supabase/scores.sql` in its SQL editor.
3. Add these Production environment variables. Keep the service-role key server-side:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Redeploy. Visit `/api/leaderboard` and confirm it returns HTTP 200 with `"source":"supabase"`. Post a score in the game and check that it appears in a different browser.

`api/leaderboard.ts` stores each score in Supabase and returns the top 10. Names are trimmed, capped at 24 characters, and stripped of control characters. Scores and thread length have to be sane integers. Unknown app IDs are dropped. The table blocks anonymous access; only the server’s service-role key can read and insert scores.

Upstash Redis still works as an alternative when `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, are set and Supabase is not.

Without database credentials in Production, the API returns 503 and scores stay in that browser’s `localStorage`. Scores already saved in a browser are not automatically transferred to the shared board.

## Assets

`public/slackbot.png` is the snake head from the previous Slackbot game. App pickups and the email mine use the logo files in `public/logos/`.

The Listen Labs, Fin, Braze, and Cresta icons come from their product sites. The added lab and model marks are from [`@lobehub/icons-static-svg` 1.107.0](https://www.npmjs.com/package/@lobehub/icons-static-svg/v/1.107.0). The title uses [Slack’s full-color icon](https://commons.wikimedia.org/wiki/File:Slack_icon_2019.svg).

Logos belong to their owners.
