# Pixel City

A multiplayer isometric city you can share with a link. Build a neighbourhood with friends, open the live SQL inspector, then switch the city to night. One update to the room changes every occupied tile in the query result.

**First milestone** — Open the same URL in two browsers, place a house in one, and see it appear in the other. Flip the lights on and see the joined data change alongside the artwork.

## From an empty lot to a shared city

1. On the home page, choose **Create a city**. Give it an optional display name. The server creates a persistent room and redirects to `/city/<random-id>`. Renaming the city keeps the link working.
2. **Copy invite link** shares the current URL. Anyone with the link can join and build. Give guests an editable nickname and colour, remembered on that device. No account or public room directory in v1. Explain the link's edit access before sharing.
3. Start with a 24 × 24 grass island, a short road and space for several neighbourhoods. Pick a road, cottage, tower, shop, tree or park. Hover for a translucent preview, tap to place, drag to lay roads, or erase one tile. Show labelled cursors for other builders.
4. Let any builder toggle **Day / Night**. Windows glow, shop signs light up and the grass cools to blue. Keep the same camera and silhouettes so the change reads instantly.
5. Open **Live SQL** to watch the subscribed query and returned rows. Close it to use the whole screen for building. Reloading or returning later restores the city.

## The visual design

Use an original, small pixel-art tileset. Start with a 64 × 32 diamond footprint, integer zoom, crisp edges and a consistent light source. Give the town a recognisable skyline with a few tall buildings, warm roofs and clusters of trees. Render back to front, with cursors and names above the scene. Test picking behind tall buildings early.

Design the recording view at 1080 × 1350. Give the city the upper 60%, with a compact tool strip and invite button. Below it, keep the SQL fixed above five readable result rows and a timing strip. On desktop, allow a side panel. On mobile, use a collapsible bottom sheet.

## What actually syncs

Proposed stack — TypeScript, React, Vite, Canvas 2D, a small Node API and Neon Postgres with [Neon Realtime](https://neon.com/docs/realtime/overview) (beta). Start with plain SQL so the inspector can display exactly what the app subscribes to.

| Table | Purpose |
| --- | --- |
| `cities` | Room ID, display name, lighting mode, lighting revision |
| `players` | Room ID, player ID, nickname, colour. Keep attribution after disconnect. |
| `buildings` | Shared catalogue of placeable items, including roads and trees, with day and night sprite keys |
| `tiles` | One occupied cell per (city_id, x, y), building ID, player ID, last edit ID |
| `presence` | Room, player, connection, cursor position, last heartbeat. Expire stale connections. |

Use a composite foreign key for player attribution within a city. Empty grass needs no row. The main subscription drives both the canvas and inspector. Use a separate city subscription for the title and sky even when the board is empty, and a small presence subscription for cursors. Throttle cursor writes, interpolate movement locally and measure load before increasing the player count.

### The live query

```sql
SELECT t.x, t.y, p.name, p.color,
       CASE WHEN c.mode = 'night'
            THEN b.night_sprite ELSE b.day_sprite END AS sprite,
       c.mode, c.revision, t.edit_id
FROM tiles t
JOIN buildings b ON b.id = t.building_id
JOIN players p ON p.city_id = t.city_id AND p.id = t.player_id
JOIN cities c ON c.id = t.city_id
WHERE t.city_id = $1
```

Use the returned sprite key directly. The server seals the room-scoped query and supplies its SQL text for display from the same source. Validate room access, actor, coordinates and catalogue IDs on the server. Keep database credentials server-side. Rate-limit creation and edits. Resolve competing placements with an atomic upsert per cell, with the last successful write winning.

### The shot that explains the JOIN

With the town built, show the actual mutation alongside the subscription.

```sql
UPDATE cities
SET mode = 'night', revision = revision + 1
WHERE id = $1
RETURNING revision;
```

Highlight the cities JOIN. Keep a few rows pinned so viewers can read the sprite change from `shop_day` to `shop_night` at the same coordinates. Flash changed cells briefly. Show the actual count of rows written and distinct result rows changed. For a second demonstration, change one player's colour and watch just their flags change.

### Measuring latency

- Run a separate read-only observer subscription in the recording browser. Start a monotonic timer immediately before sending the write. Match the observer's update by edit ID or the returned city revision. Retain receive timestamps if the subscription beats the HTTP response.
- Label the number **Write → live query**. It includes the API and network trip and ends when the observer receives the change. Keep optimistic previews and animation time out of it. Measure the first matching change separately from the time for the whole city to settle.
- Derive the count from the before and after query results keyed by coordinates. For the night shot, pause scripted placements and wait for every occupied tile to carry the new revision. Show pending or interrupted states honestly. Exclude initial snapshots, missed matches and reconnects from timing samples.
- Keep a small sparkline of recent measured writes. Use a separate placement sample series so a city-wide change is easy to distinguish.

## Build order and exit checks

1. **Prove the query.** Seed two rooms and a handful of tiles. Test the query against Neon with two independent clients. Update a tile, a player and a city. Confirm the expected rows change, the other room stays untouched and the observer timing works. Check how the SDK delivers a large joined update.
2. **Make it playable.** Add room creation, invite links, guest identity, persistence and a simple isometric renderer. Verify placement, replacement, erasing, simultaneous edits and reloads in two browsers.
3. **Make it feel shared.** Add presence, touch controls, finished sprites, road connections, day/night and reconnect handling. Verify stale cursors disappear and previously placed buildings survive departures.
4. **Make the data legible.** Build the inspector, pinned rows, changed-cell highlights, write counts and latency display. Test an empty city, a full board and eight active clients. Record actual timings and check for dropped frames.
5. **Capture the demo.** Use a dedicated room with a repeatable layout. Drive additional builders through real clients and the normal write path. Identify scripted clients in the demo notes. Keep reset tooling out of shared guest rooms. Verify captions, SQL and numbers at phone size.

## Proposed 40-second cut

| Time | Picture |
| --- | --- |
| 0–4s | A tiny island. Copy its URL. A second browser joins and a named cursor appears. |
| 4–14s | Several builders lay roads, plant trees and raise a skyline. Rows flash below each placement. |
| 14–21s | One builder changes colour. Follow their flags across the city and highlight the players JOIN. |
| 21–27s | Hold on the finished town. Reveal the single UPDATE and highlight the cities JOIN. |
| 27–34s | Switch to night in real time. Watch the windows light up and the sprite column change. Hold on the measured counts and latency. |
| 34–40s | Pull back to the glowing city. End on “Build a city with friends” and the playable URL. |

Keep the first release focused on shared building. Leave simulation, budgets, traffic and public discovery for later.
