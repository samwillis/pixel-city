# Pixel City

Build a shared 24 × 24 island in React, Vite and Canvas 2D. A Hono API runs on Neon Functions (Node.js 24) in Frankfurt. It writes to Neon Postgres through a pooled pg connection and seals room-specific queries. Browsers call the Function directly over HTTPS and subscribe directly through Neon Realtime over WebSockets. Vercel is configured for static hosting and the city route only.

The browser keeps a random guest ID per room in local storage and sends it in the POST body. Each request is a simple cross-origin text POST carrying JSON, with no cookies or credentials in the URL. The Function checks the allowed origin, hashes the guest ID and looks up the corresponding player. This is a shared guest demo. Anyone with a room link can edit. Rate limits are per Function isolate.

## Run locally

Use Node 22.12+ and npm. The frontend defaults to the deployed Pixel City Function. Set `VITE_CITY_API` to use a different Function origin.

```sh
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). For a production build, stop the development server, run `npm run build`, then `npm start`.

## Backend and hosting

- The local `.env.local` supplies `DATABASE_URL`, `NEON_REALTIME_URL` and `NEON_REALTIME_SECRET` for schema setup, tests and Function deployment. Keep these server-side. The static frontend needs none of them.
- `npm run db:setup` applies the schema. `npm run deploy:api` deploys the city Function to the Pixel City project's main branch. The Function receives its database connection from Neon.
- `vercel.json` builds the frontend and serves `index.html` for room links. After assigning a hosting domain, set `CITY_ORIGIN` in the local deployment environment to its HTTPS origin and apply the origin update with `npm run deploy:api -- --update-existing`. This includes the new origin in both Realtime and Function allowlists. Keep the variable set for later deploys. Use the canonical production domain for invites.

## Try it

1. Create a city. Open the invite URL in another browser profile for an independent builder. Tabs in the same profile share identity.
2. Pick a tool with the toolbar or keys 1–8. Click to build, drag to pan or drag the road tool to connect streets. Use the hand to inspect a building and pin its row. Use the wheel or zoom controls to change scale.
3. Change your name or flag colour with the profile button. The **Tiles** subscription joins tiles to players, so your previous buildings update too. Lighting is a shared room setting.
4. Open **SQL** and switch to **Cursors**. Move across the island to see fractional grid positions, including your own. Cursor writes are sampled every 80 ms at most, with one request in flight. The board interpolates remote movement. Inactive cursors disappear after 25 seconds.

Both tabs show the exact SQL sealed by the server. The compact tables omit internal IDs and timestamps. Each sparkline holds the last 30 local timings, measured with a monotonic clock immediately before the HTTP write until a second WebSocket subscriber receives its matching edit or move ID. The number includes network and server time. It excludes pre-write sampling, UI rendering, other people's writes, idle heartbeats and initial snapshots.

## Verify

Run `npm test` with Chrome installed. Playwright uses the current server or starts one. Tests create temporary rooms in the configured database and remove them afterwards. Coverage includes eight clients, a full island, attribution, room isolation, touch input, roads, cursor queries and timing.

[Sprite sheet](./buildings.png) · [Design plan](./PLAN.md)
