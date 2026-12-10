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
2. In the Vercel marketplace, add the Upstash Redis integration on its free tier.
3. Confirm these environment variables exist for Production:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
4. Deploy.

`api/leaderboard.ts` reads and writes the top 10. The token stays on the server. Names are trimmed, capped at 24 characters, and stripped of control characters. Scores and thread length have to be sane integers. Unknown app ids are dropped.

If those variables are missing in a deployed build, the API returns 503 and the game keeps the board in `localStorage`.

## Assets

`public/slackbot.png` is the snake head from the previous Slackbot game. App pickups and the email mine use the logo files in `public/logos/`.

The Listen Labs, Fin, Braze, and Cresta icons come from their product sites. The added lab and model marks are from [`@lobehub/icons-static-svg` 1.107.0](https://www.npmjs.com/package/@lobehub/icons-static-svg/v/1.107.0). The title uses [Slack’s full-color icon](https://commons.wikimedia.org/wiki/File:Slack_icon_2019.svg).

Logos belong to their owners.
