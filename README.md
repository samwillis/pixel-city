# Pixel City

Build a shared 24 × 24 island in React, Vite and Canvas 2D. The Node server writes to Neon Postgres and seals room-specific queries. Browsers subscribe directly through Neon Realtime.

## Run locally

Use Node 22.12+ and a Neon project with Realtime enabled. Allow `http://localhost:5173` in the branch's Realtime origins. This checkout already has the local configuration. On a fresh checkout, put `DATABASE_URL`, `NEON_REALTIME_URL` and `NEON_REALTIME_SECRET` in the ignored `.env.local` file.

```sh
npm ci
npm run db:setup
npm run dev
```

Open [localhost:5173](http://localhost:5173). For a production build, stop the development server, run `npm run build`, then `npm start`. Both modes bind to localhost by default. To share beyond this machine, serve the app and API together over HTTPS, configure the host and port, and allow that origin on the Neon branch. Treat room URLs as editable links. Anyone with one can replace or erase tiles.

## Try it

1. Create a city. Open the invite URL in another browser profile for an independent builder. Tabs in the same profile share identity.
2. Pick a tool with the toolbar or keys 1–8. Click to build, drag to pan or drag the road tool to connect streets. Use the hand to inspect a building and pin its row. Use the wheel or zoom controls to change scale.
3. Change your name or flag colour with the profile button. The **Tiles** subscription joins tiles to players, so your previous buildings update too. Lighting is a shared room setting.
4. Open **SQL** and switch to **Cursors**. Move across the island to see fractional grid positions, including your own. Cursor writes are sampled every 80 ms at most, with one request in flight. The board interpolates remote movement. Inactive cursors disappear after 25 seconds.

Both tabs show the exact SQL sealed by the server. The compact tables omit internal IDs and timestamps. Each sparkline holds the last 30 local timings, measured with a monotonic clock immediately before the HTTP write until a second WebSocket subscriber receives its matching edit or move ID. The number includes network and server time. It excludes pre-write sampling, UI rendering, other people's writes, idle heartbeats and initial snapshots.

## Verify

Run `npm test` with Chrome installed. Playwright uses the current server or starts one. Tests create temporary rooms in the configured database and remove them afterwards. Coverage includes eight clients, a full island, attribution, room isolation, touch input, roads, cursor queries and timing.

[Sprite sheet](./buildings.png) · [Design plan](./PLAN.md)
