# Pixel City

[Open Pixel City](https://br-blue-moon-bhb8l8kl-city.compute.c-10.eu-central-1.aws.neon.tech/) · [Explore Maple Harbour](https://br-blue-moon-bhb8l8kl-city.compute.c-10.eu-central-1.aws.neon.tech/city/02f5d1d5-0617-44ff-ab12-aa966e2546a4) · [Explore Juniper Bay](https://br-blue-moon-bhb8l8kl-city.compute.c-10.eu-central-1.aws.neon.tech/city/7502cd20-bfea-48a9-9f43-33806ec47adf) · [Explore Coral Bay](https://br-blue-moon-bhb8l8kl-city.compute.c-10.eu-central-1.aws.neon.tech/city/622e8875-dad7-4e91-8da9-adaa35912f91)

Build a 36 × 36 pixel city with friends. Open the SQL inspector to see [Neon Realtime](https://neon.com/docs/realtime/overview) sync buildings, cursors and player profiles across browsers.

[![Maple Harbour with a waterfront, downtown streets, three other builders’ cursors and the live SQL inspector](docs/screenshots/maple-harbour.png)](https://br-blue-moon-bhb8l8kl-city.compute.c-10.eu-central-1.aws.neon.tech/city/02f5d1d5-0617-44ff-ab12-aa966e2546a4)

## Starting landscape

Each new room gets a randomized coastline, river and groves with space to build near the centre. The Function saves them once as ordinary tiles credited to Nature. Nature has no cursor and does not count as a visitor. Open **Build catalogue → Terrain**, choose **Water** or **Beach** and drag to paint. Banks connect automatically. **Erase** returns any cell to grass. Older grass rooms can use the same tools.

## Try it

1. Create a city. Open the invite URL in another browser profile for an independent builder. Tabs in the same profile share identity.
2. Press **B** or tap the grid icon to browse 50 items in nine categories. Keys 1–8 select the original shortcuts. Click to build, drag to pan or drag the road tool to connect streets. Use the hand to inspect a building and pin its row. Use the wheel or zoom controls to change scale.
3. Change your name or flag colour with the profile button. The **Tiles** subscription joins tiles to players, so your previous buildings update too. Lighting is a shared room setting.
4. The SQL inspector opens on **Cursors** by default. On small screens, tap **SQL** to open it. Move across the island to see fractional grid positions and the selected tool for each player. A translucent preview shows other builders’ selections before they commit a tile. Switching to the hand or leaving the board clears the preview. Cursor writes are sampled every 80 ms at most, with one request in flight. The board interpolates remote movement. Inactive cursors disappear after 25 seconds.

Both tabs show the exact SQL sealed by the server. The compact tables omit internal IDs and timestamps. Each sparkline holds the last 30 local timings, measured with a monotonic clock immediately before the HTTP write until a second WebSocket subscriber receives its matching edit or move ID. The number includes network and server time. It excludes pre-write sampling, UI rendering, other people's writes, idle heartbeats and initial snapshots.

## Run locally

Use Node 22.12+ and npm. The frontend defaults to the deployed Pixel City Function. Set `VITE_CITY_API` to use a different Function origin.

```sh
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). For a production build, stop the development server, run `npm run build`, then `npm start`.

## Backend and hosting

One Neon Function running Hono on Node.js 24 in Frankfurt serves the frontend and API. It writes to Neon Postgres through a pooled pg connection and seals room-specific queries. Browsers call the Function directly over HTTPS and subscribe directly through Neon Realtime over WebSockets.

The browser keeps a random guest ID per room in local storage and sends it in the POST body. Each request is a text POST carrying JSON, with no cookies or credentials in the URL. The Function checks the allowed origin, hashes the guest ID and looks up the corresponding player. This is a shared guest demo. Anyone with a room link can edit. Rate limits are per Function isolate.

This checkout targets the public Pixel City demo. To host your own copy, update the project ID in the deploy script, the allowed origins in `neon.ts`, the hosted test URL and `VITE_CITY_API` to point to your own deployment. See the [Neon Realtime overview](https://neon.com/docs/realtime/overview) for setup.

- The local `.env.local` supplies `DATABASE_URL`, `NEON_REALTIME_URL` and `NEON_REALTIME_SECRET` for schema setup, tests and Function deployment. Keep these server-side. The static frontend needs none of them.
- `npm run db:setup` applies the schema. The Function receives its database connection from Neon.
- `npm run deploy` builds the Vite app, embeds its public output using `scripts/site.mjs`, checks TypeScript and deploys the city Function to the Pixel City project's main branch. Run the build before standalone type checks to generate the ignored asset manifest.
- The Function serves the same entry page for `/` and `/city/<id>`. Hashed assets are cached for a year. Both local and hosted browser origins are configured in `neon.ts`.

## Verify

Run `npm test` with Chrome installed, or `npm run test:hosted` to target the deployed Function. Playwright uses the current server or starts one. Tests create temporary rooms in the configured database and remove them afterwards. Coverage includes eight clients, a full island, attribution, room isolation, touch input, roads, cursor queries and timing. The catalogue test checks that an Office tower and a Factory preview remotely before placement and sync to a second browser after placement.

## Project guide

- [Frontend](src/) contains the React UI, map renderer and pixel art.
- [Backend](backend/) contains the Neon Function, database schema and terrain generator.
- [Scripts](scripts/) package the site and set up Postgres.
- [Tests](tests/) cover multiplayer behavior and generated landscapes.
- [Design notes](docs/design.md) and [art studies](docs/art/) show how Pixel City evolved.

[Home screen](docs/screenshots/home.png) · [Fresh map](docs/screenshots/juniper-bay.png) · [Build catalogue](docs/screenshots/catalogue.png)

The home screen uses the official Neon [day](https://neon.com/brand/neon-logo-light-mono.svg) and [night](https://neon.com/brand/neon-logo-dark-mono.svg) marks and Jersey 10 pixel lettering.
