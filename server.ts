import express from "express";
import { rateLimit } from "express-rate-limit";
import { createHash, randomUUID } from "node:crypto";
import { createRealtime, rawSql } from "@neon/realtime/server";
import { pool } from "./db.ts";
import { colors, kinds, size } from "./src/buildings.ts";
const sql = `SELECT t.x, t.y, t.building,
       p.name, p.color, t.edit_id
FROM tiles t
JOIN players p ON p.id = t.player_id
WHERE t.city_id = $1`;
const queries = {
  tiles: sql,
  city: "SELECT name, night FROM cities WHERE id = $1",
  guests: `SELECT s.x, s.y, p.name, p.color,
       s.connection, s.seen, s.move_id
FROM presence s
JOIN players p ON p.id = s.player_id
WHERE s.city_id = $1`,
};
const rt = createRealtime({
  secret: process.env.NEON_REALTIME_SECRET!,
  db: new URL(process.env.DATABASE_URL!).pathname.slice(1),
});
const app = express();
const uuid = (s: unknown) =>
  typeof s === "string" &&
  /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
const clean = (s: unknown, len: number) =>
  typeof s === "string" ? s.trim().slice(0, len) : "";
const port = Number(process.env.PORT || 5173);
const prod = process.argv.includes("--production");
app.use(
  "/api",
  express.json({ limit: "3kb" }),
  rateLimit({ windowMs: 60000, limit: 6000 }),
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      !req.is("application/json") ||
      req.get("sec-fetch-site") === "cross-site"
    )
      return res.sendStatus(403);
    let token = req.headers.cookie?.match(/(?:^|; *)pixel=([^;]+)/)?.[1];
    if (!uuid(token)) {
      token = randomUUID();
      res.cookie("pixel", token, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 31536000000,
        secure: req.secure,
      });
    }
    res.locals.guest = createHash("sha256").update(token!).digest("hex");
    next();
  },
);
app.post(
  "/api/create",
  rateLimit({ windowMs: 60000, limit: 20 }),
  async (req, res) => {
    const { rows } = await pool.query(
      "insert into cities(name) values($1) returning id",
      [clean(req.body.name, 32) || "Sunset Bay"],
    );
    res.json(rows[0]);
  },
);
app.post("/api/:city/:action", async (req, res) => {
  const { city, action } = req.params;
  if (!uuid(city)) return res.sendStatus(404);
  const { guest } = res.locals;
  const { x, y, building, edit_id, connection } = req.body;
  const name = clean(req.body.name, 16),
    color = colors.includes(req.body.color) ? req.body.color : colors[0];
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
    if (!rows.length) return res.sendStatus(404);
    return res.json({
      player: rows[0],
      sql,
      cursorSql: queries.guests,
      url: process.env.NEON_REALTIME_URL,
    });
  }
  if (action === "cursor") {
    if (
      !uuid(connection) ||
      !uuid(req.body.move_id) ||
      ![x, y].every((n) => Number.isFinite(n) && n >= -1 && n < size)
    )
      return res.sendStatus(400);
    const update = await pool.query(
      `insert into presence(city_id,connection,player_id,x,y,move_id)
    select city_id,$2,id,$4,$5,$6 from players where city_id=$1 and guest=$3
    on conflict(city_id,connection) do update set x=$4,y=$5,seen=now(),move_id=$6
    where presence.player_id=excluded.player_id`,
      [city, connection, guest, x, y, req.body.move_id],
    );
    if (!update.rowCount) return res.sendStatus(403);
    return res.json({ ok: true });
  }
  const player = (
    await pool.query("select id from players where city_id=$1 and guest=$2", [
      city,
      guest,
    ])
  ).rows[0]?.id;
  if (!player) return res.sendStatus(403);
  if (action === "live") {
    const sealed = await Promise.all(
      Object.entries(queries).map(async ([key, q]) => [
        key,
        await rt.seal({ query: rawSql(q, [city]) }),
      ]),
    );
    return res.json(Object.fromEntries(sealed));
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
    else return res.sendStatus(400);
  } else return res.sendStatus(400);
  res.json({ ok: true });
});
app.use("/api", ((err, req, res, next) => {
  console.error(err.message);
  res.sendStatus(500);
}) as express.ErrorRequestHandler);
if (prod) {
  app.use(express.static("dist"));
  app.get("/{*path}", (_, res) =>
    res.sendFile("dist/index.html", { root: process.cwd() }),
  );
} else {
  const vite = await import("vite");
  const dev = await vite.createServer({
    server: { middlewareMode: true, hmr: false },
  });
  app.use(dev.middlewares);
}
app.listen(port, process.env.HOST || "localhost", () =>
  console.log("Pixel City on http://localhost:" + port),
);
