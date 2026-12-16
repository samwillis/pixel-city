import { Hono } from "hono";
import site from "./site.generated.json";

import { bodyLimit } from "hono/body-limit";
import { createHash } from "node:crypto";
import { createRealtime, rawSql } from "@neon/realtime/server";
import { seedCity, terrain } from "./terrain.ts";
import { pool } from "./pool.ts";
import { colors, kinds, size } from "../src/buildings.ts";
const sql = `SELECT t.x, t.y, t.building,
       p.name, p.color, t.edit_id
FROM tiles t
JOIN players p ON p.id = t.player_id
WHERE t.city_id = $1`;
const queries = {
  tiles: sql,
  city: "SELECT name, night FROM cities WHERE id = $1",
  guests: `SELECT s.x, s.y, s.tool, p.name, p.color,
       s.connection, s.seen, s.move_id
FROM presence s
JOIN players p ON p.id = s.player_id
WHERE s.city_id = $1`,
};
const rt = createRealtime({
  secret: process.env.LIVE_SECRET!,
  db: new URL(process.env.DATABASE_URL!).pathname.slice(1),
});
const app = new Hono<{ Variables: { guest: string } }>();
const assets = new Map(
  Object.entries(site).map(([path, file]) => [
    path,
    { type: file.type, body: Buffer.from(file.data, "base64") },
  ]),
);
app.get("*", (c) => {
  const path = c.req.path;
  const html = path === "/" || /^\/city\/[a-f0-9-]+\/?$/i.test(path);
  const file = assets.get(html ? "/index.html" : path);
  if (!file) return c.notFound();
  return new Response(file.body, {
    headers: {
      "Content-Type": file.type,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": path.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      "Referrer-Policy": "strict-origin",
    },
  });
});
const uuid = (s: unknown) =>
  typeof s === "string" &&
  /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
const clean = (s: unknown, len: number) =>
  typeof s === "string" ? s.trim().slice(0, len) : "";
// Per-isolate backstop for guest writes. The platform may run multiple isolates.
const counts = new Map<string, number>();
let minute = 0;
function allowed(bucket: string, max: number) {
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) {
    counts.clear();
    minute = now;
  }
  const n = (counts.get(bucket) ?? 0) + 1;
  counts.set(bucket, n);
  return n <= max;
}
const origins = new Set((process.env.APP_ORIGINS ?? "").split(","));
app.use("/api/*", async (c, next) => {
  const origin = c.req.header("origin");
  if (!origin || !origins.has(origin)) return c.body(null, 403);
  c.header("Cache-Control", "no-store");
  c.header("Vary", "Origin");
  c.header("Access-Control-Allow-Origin", origin);
  if (c.req.method === "OPTIONS") {
    c.header("Access-Control-Allow-Methods", "POST");
    c.header("Access-Control-Allow-Headers", "Content-Type");
    c.header("Access-Control-Max-Age", "600");
    return c.body(null, 204);
  }
  await next();
});
app.use("/api/*", bodyLimit({ maxSize: 3072 }), async (c, next) => {
  if (!c.req.header("content-type")?.startsWith("text/plain"))
    return c.body(null, 415);
  const token = (await c.req.json())?.guest;
  if (!uuid(token)) return c.body(null, 400);
  const guest = createHash("sha256").update(token).digest("hex");
  c.set("guest", guest);
  if (!allowed(guest, 6000)) return c.body(null, 429);
  await next();
});
app.post("/api/create", async (c) => {
  if (!allowed("new:" + c.get("guest"), 20) || !allowed("allCities", 100))
    return c.body(null, 429);
  const body = await c.req.json();
  const { rows } = await pool.query(
    "WITH city AS (INSERT INTO cities(name) VALUES($1) RETURNING id)" +
      seedCity,
    [clean(body.name, 32) || "Sunset Bay", JSON.stringify(terrain())],
  );
  return c.json(rows[0]);
});
app.post("/api/:city/:action", async (c) => {
  const { city, action } = c.req.param();
  const guest = c.get("guest");
  const body = await c.req.json();
  if (!uuid(city)) return c.body(null, 404);
  const { x, y, building, edit_id, connection } = body;
  const name = clean(body.name, 16),
    color = colors.includes(body.color) ? body.color : colors[0];
  if (action === "join") {
    await pool.query(
      "delete from presence where city_id=$1 and seen<now()-interval '1 minute'",
      [city],
    );
    const { rows } = await pool.query(
      `insert into players(city_id,guest,name,color)
 select id,$2,$3,$4 from cities where id=$1
 on conflict(city_id,guest) do update set guest=excluded.guest returning name,color`,
      [city, guest, name || "Builder", color],
    );
    if (!rows.length) return c.body(null, 404);
    return c.json({
      player: rows[0],
      sql,
      cursorSql: queries.guests,
      url: process.env.LIVE_URL,
    });
  }
  if (action === "cursor") {
    if (
      !uuid(connection) ||
      !uuid(body.move_id) ||
      (body.tool != null && ![...kinds, "Move", "Erase"].includes(body.tool)) ||
      ![x, y].every((n) => Number.isFinite(n) && n >= -1 && n < size)
    )
      return c.body(null, 400);
    const update = await pool.query(
      `insert into presence(city_id,connection,player_id,x,y,move_id,tool)
    select city_id,$2,id,$4,$5,$6,$7 from players where city_id=$1 and guest=$3
    on conflict(city_id,connection) do update set x=$4,y=$5,seen=now(),move_id=$6,tool=$7
    where presence.player_id=excluded.player_id`,
      [city, connection, guest, x, y, body.move_id, body.tool ?? null],
    );
    if (!update.rowCount) return c.body(null, 403);
    return c.json({ ok: true });
  }
  const player = (
    await pool.query("select id from players where city_id=$1 and guest=$2", [
      city,
      guest,
    ])
  ).rows[0]?.id;
  if (!player) return c.body(null, 403);
  if (action === "live") {
    const sealed = await Promise.all(
      Object.entries(queries).map(async ([key, q]) => [
        key,
        await rt.seal({ query: rawSql(q, [city]) }),
      ]),
    );
    return c.json(Object.fromEntries(sealed));
  }
  if (action === "profile" && name) {
    await pool.query("update players set name=$1,color=$2 where id=$3", [
      name,
      color,
      player,
    ]);
  } else if (action === "light") {
    await pool.query("update cities set night=not night where id=$1", [city]);
  } else if (action === "leave" && uuid(connection)) {
    await pool.query(
      "delete from presence where city_id=$1 and player_id=$2 and connection=$3",
      [city, player, connection],
    );
  } else if (
    action === "tile" &&
    [x, y].every((n) => Number.isInteger(n) && n >= 0 && n < size)
  ) {
    if (building === "Erase")
      await pool.query("delete from tiles where city_id=$1 and x=$2 and y=$3", [
        city,
        x,
        y,
      ]);
    else if (kinds.includes(building) && uuid(edit_id))
      await pool.query(
        `insert into tiles(city_id,x,y,building,player_id,edit_id) values($1,$2,$3,$4,$5,$6)
 on conflict(city_id,x,y) do update set building=$4,player_id=$5,edit_id=$6`,
        [city, x, y, building, player, edit_id],
      );
    else return c.body(null, 400);
  } else return c.body(null, 400);
  return c.json({ ok: true });
});

app.onError((e, c) => {
  if (e instanceof SyntaxError) return c.body(null, 400);
  console.error(e.message);
  return c.body(null, 500);
});
export default app;
