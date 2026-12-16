# Pixel City

A multiplayer isometric city you can share with a link. Eight friends turn a coastal island into a town. As each building goes up, a tiny flag shows who built it. The live SQL inspector shows the same placement arriving with the builder’s name and colour.

**First milestone** — Open the same URL in two browsers. When Sam places a house, the second browser should show the house, Sam’s flag and a matching result row. Hover over the house to see “Built by Sam”.

## From an empty lot to a shared city

1. On the home page, choose **Create a city**. Give it an optional display name. The server creates a persistent room and redirects to `/city/<random-id>`. Renaming the city keeps the link working.
2. **Copy invite link** shares the current URL. Anyone with the link can join and build. Give guests an editable nickname and colour, remembered on that device. No account or public room directory in v1. Explain the link's edit access before sharing.
3. Start with a 36 × 36 island with a river, beach and groves, space for several neighbourhoods. Pick a road, cottage, tower, shop, tree or park. Hover for a translucent preview, tap to place, drag to paint roads, beaches or water, or erase back to grass. Show named cursors in each builder’s colour. Match the flag on each building to its builder’s cursor. Hover or tap to see a small avatar and the builder’s name.
4. Let any builder toggle **Day / Night**. Windows glow, shop signs light up and the grass cools to blue. Keep the same camera and silhouettes so the change reads instantly.
5. Open **Live SQL** to watch the subscribed query and returned rows. Close it to use the whole screen for building. Reloading or returning later restores the city.

## The visual design

Use an original, small pixel-art tileset. Start with a 64 × 32 diamond footprint, integer zoom, crisp edges and a consistent light source. Give the town a recognisable skyline with a few tall buildings, warm roofs and clusters of trees. Render back to front, with cursors and names above the scene. Test picking behind tall buildings early.

Draw doors, signs, window sills and clocks in the plane of their wall. Keep verticals upright and step horizontal edges one pixel per two pixels across, reversing the slope on the opposite face. Wrap details around round walls using the same ellipse as the base. Shade domes with a curved highlight and a shadow around the lower edge. Check tower silhouettes at 64 × 80 in both day and night lighting before adding ornament.

Design the recording view at 1080 × 1350. Give the city the upper 60%, with a compact tool strip and invite button. Below it, keep the SQL fixed above five readable result rows and a timing strip. On desktop, allow a side panel. On mobile, use a collapsible bottom sheet.

## What actually syncs

Stack — TypeScript, React, Vite, Canvas 2D, a Hono API on Neon Functions and Neon Postgres with [Neon Realtime](https://neon.com/docs/realtime/overview) (beta). Start with plain SQL so the inspector can display exactly what the app subscribes to.

| Table | Purpose |
| --- | --- |
| `cities` | Room ID, display name and lighting mode |
| `players` | Globally unique player ID, room ID, name and colour. Keep attribution after disconnect. |
| `tiles` | One row per occupied (city_id, x, y), with building type, player ID and last edit ID |
| `presence` | Room, player, connection, cursor position and last heartbeat. Expire stale connections. |

The player who placed the current tile gets credit. Replacing it assigns credit to the new builder. Anyone in the room can still edit it. Generate a randomized landscape once when the room is created. Store each initial water, beach and tree tile in the same joined result under Nature. Erasing a tile leaves an empty grass cell.

### One live JOIN for builder attribution

```sql
SELECT t.x, t.y, t.building, p.name, p.color, t.edit_id
FROM tiles t
JOIN players p ON p.id = t.player_id
WHERE t.city_id = $1
```

The canvas and inspector share this subscription. Each placement supplies the coordinates and building type. The JOIN supplies the builder’s current name and flag colour, even after their cursor disappears. A profile edit updates attribution on all their existing tiles without rewriting them. Generate the avatar locally from the name and colour.

Keep the query visible as the city grows. When Sam places a green-flagged shop at (8, 12), briefly highlight the corresponding row and show a green swatch beside Sam’s name. Let viewers pin a row by selecting its tile. Keep `edit_id` in the SQL for timing and hide its values from the compact table.

The inspector has two bottom tabs. **Tiles** shows the query above. **Cursors** shows the live presence query, including the local player. Flash the coordinates that change and measure cursor movement separately from building placement.

```sql
SELECT s.x, s.y, s.tool, p.name, p.color,
       s.connection, s.seen, s.move_id
FROM presence s
JOIN players p ON p.id = s.player_id
WHERE s.city_id = $1
```

Subscribe separately to room settings and cursor presence. Map building types to day and night artwork in the client. Changing the lighting redraws the scene without changing tile results. Throttle cursor writes and interpolate movement locally.

### Room integrity

The server seals the room-scoped query and supplies its SQL text for display from the same source. Enforce a composite foreign key from `tiles(city_id, player_id)` to a unique `players(city_id, id)` pair. Derive the builder from the guest session and validate room access, coordinates and building type on the server. Keep database credentials server-side. Rate-limit creation and edits. Resolve competing placements with an atomic upsert per cell, with the last successful write winning.

### Measuring placement latency

- In the recording browser, start an independent read-only subscription and wait for the initial snapshot. Give each local placement a unique edit ID. Start a monotonic timer immediately before sending the write and stop when the observer receives that ID in the joined result.
- Label the number **Write → live query**. It includes the API and network trip. Exclude optimistic previews and rendering time. Show everyone’s placements but only time writes originating in the recording browser so both timestamps share a clock.
- Show the latest matched placement and a small sparkline of recent samples. Exclude snapshots, reconnects and unmatched writes. Clear pending samples on disconnect. A placement overwritten before observation has no measured latency.

## Build order and exit checks

1. **Prove the query.** Seed two rooms and a handful of tiles. Test the query against Neon with two independent clients. Place tiles for two players. Rename one player and confirm only their tiles update. Check that a second room stays untouched, a lighting change leaves tile results alone and observer timings match the right placements.
2. **Make it playable.** Add room creation, invite links, guest identity, persistence and a simple isometric renderer. Verify placement, replacement, erasing, simultaneous edits and reloads in two browsers.
3. **Make it feel shared.** Add presence, touch controls, finished sprites, road connections, day/night and reconnect handling. Verify stale cursors disappear and previously placed buildings survive departures.
4. **Make the data legible.** Build the inspector, pinned rows, changed-cell highlights, builder colours and placement latency. Test an empty city, a full board and eight active clients. Record actual timings and check for dropped frames.
5. **Capture the demo.** Use a dedicated room with a repeatable layout. Drive additional builders through real clients and the normal write path. Identify scripted clients in the demo notes. Keep reset tooling out of shared guest rooms. Verify captions, SQL and numbers at phone size.

## Proposed 40-second cut

| Time | Picture |
| --- | --- |
| 0–4s | A tiny island. Copy its URL. A second browser joins and a named cursor appears. |
| 4–14s | Eight named cursors lay roads, plant trees and raise a skyline. Flags and result rows appear together. |
| 14–21s | Follow Sam’s cursor as a shop goes up. Hover to reveal “Built by Sam”. Hold the matching row beneath the live query. |
| 21–32s | Keep building. Show different builders’ names, colours and placements arriving alongside the measured latency. |
| 32–37s | Switch to night. Hold the camera still as shop signs and windows light up. |
| 37–40s | Pull back to the glowing city. End on “Build a city with friends” and the playable URL. |

Keep the first release focused on shared building. Leave simulation, budgets, traffic and public discovery for later.
