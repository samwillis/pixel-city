import { useEffect, useRef, useState } from "react";
import { createRealtimeClient } from "@neon/realtime/client";
import type { SealedLiveQuery } from "@neon/realtime/server";
import {
  colors,
  key,
  type Cell,
  type Player,
  type Tile,
  type Guest,
  type City,
  type Kind,
  type Tool,
} from "./buildings";
export const id = location.pathname.split("/")[2];
export const api =
  import.meta.env.VITE_CITY_API ??
  "https://br-blue-moon-bhb8l8kl-city.compute.c-10.eu-central-1.aws.neon.tech";
const guestKey = "pixel:guest:" + (id || "home");
const guest = localStorage.getItem(guestKey) ?? crypto.randomUUID();
localStorage.setItem(guestKey, guest);
export async function post(path: string, data: object = {}) {
  const res = await fetch(api + "/api/" + path, {
    method: "POST",
    // Sending JSON as plain text keeps these cross-origin POSTs simple.
    credentials: "omit",
    referrerPolicy: "strict-origin",
    redirect: "error",
    body: JSON.stringify({ ...data, guest }),
    keepalive: path.endsWith("leave"),
  });
  if (!res.ok)
    throw Error(
      res.status === 404
        ? "City not found. Check the invite link."
        : res.status === 429
          ? "Too many edits. Please wait a moment."
          : "Could not save. Check your connection.",
    );
  return res.json();
}
const request = (action: string, data?: object) =>
  post(id + "/" + action, data);
const random = Math.floor(Math.random() * colors.length);
const initial: Player = JSON.parse(
  localStorage.getItem("builder") || "null",
) ?? {
  name: ["Pip", "Maple", "Fern", "Mochi", "Sky", "Sunny"][random],
  color: colors[random],
};
type Seals = {
  tiles: SealedLiveQuery<Tile>;
  guests: SealedLiveQuery<Guest>;
  city: SealedLiveQuery<City>;
};
export function useCity(tool: Tool) {
  const selected = useRef(tool);
  useEffect(() => {
    selected.current = tool;
  }, [tool]);
  const [player, setPlayer] = useState(initial);
  const [city, setCity] = useState<City>();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [sql, setSql] = useState("");
  const [cursorSql, setCursorSql] = useState("");
  const [cursorTimes, setCursorTimes] = useState<number[]>([]);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [changed, setChanged] = useState<string[]>([]);
  const [times, setTimes] = useState<number[]>([]);
  const [status, setStatus] = useState("connecting");
  const [error, setError] = useState("");
  const [connection] = useState(() => crypto.randomUUID());
  const cursor = useRef({ x: -1, y: -1 });
  const pending = useRef(new Map<string, number>());
  const report = (e: Error) => setError(e.message);
  useEffect(() => {
    let stopped = false;
    const cleanup: (() => void)[] = [];
    async function start() {
      const info = await request("join", initial);
      const sealed: Seals = await request("live");
      if (stopped) return;
      setPlayer(info.player);
      setSql(info.sql);
      setCursorSql(info.cursorSql);
      const client = createRealtimeClient({ url: info.url });
      const observer = createRealtimeClient({ url: info.url });
      const data = client.subscribe(sealed.tiles);
      const settings = client.subscribe(sealed.city);
      const presence = client.subscribe(sealed.guests);
      const moves = observer.subscribe(sealed.guests);
      const timing = observer.subscribe(sealed.tiles);
      cleanup.push(() => {
        client.close();
        observer.close();
      });
      const states = new Map<string, string>();
      function state(channel: string, s: string, e: unknown) {
        states.set(channel, s);
        if (s === "error") {
          console.error(channel, e);
          setError("Live connection failed. Reload to reconnect.");
        }
        setStatus(
          states.size === 5 && [...states.values()].every((v) => v === "live")
            ? "live"
            : "connecting",
        );
      }
      let previous: Tile[] = [];
      let baseline = true;
      data.onChange((s) => {
        state("tiles", s.status, s.error);
        if (s.status !== "live" || !s.data) {
          baseline = true;
          return;
        }
        const old = new Map(previous.map((t) => [key(t), t]));
        const fresh = s.data.filter((t) => {
          const p = old.get(key(t));
          return (
            !p ||
            p.edit_id !== t.edit_id ||
            p.name !== t.name ||
            p.color !== t.color
          );
        });
        const touched = new Set(fresh.map(key));
        const latest = new Map(s.data.map((t) => [key(t), t]));
        previous = [
          ...fresh,
          ...previous.filter((t) => !touched.has(key(t)) && latest.has(key(t))),
        ];
        setTiles(previous);
        setChanged(baseline ? [] : [...touched]);
        baseline = false;
      });
      settings.onChange((s) => {
        state("city", s.status, s.error);
        if (s.data?.[0]) setCity(s.data[0]);
      });
      let peers: readonly Guest[] = [];
      const active = () =>
        setGuests(
          peers.filter((g) => Date.now() - new Date(g.seen).getTime() < 25000),
        );
      presence.onChange((s) => {
        state("presence", s.status, s.error);
        peers = s.data ?? [];
        active();
      });
      let ready = false;
      timing.onChange((s) => {
        const now = performance.now();
        state("timing", s.status, s.error);
        if (!ready || s.status !== "live") {
          pending.current.clear();
          ready = s.status === "live";
          return;
        }
        for (const tile of s.data ?? []) {
          const start = pending.current.get(tile.edit_id);
          if (start === undefined) continue;
          pending.current.delete(tile.edit_id);
          setTimes((t) => [...t.slice(-29), Math.round(now - start)]);
        }
      });
      const moving = new Map<string, number>();
      let observing = false;
      moves.onChange((s) => {
        const now = performance.now();
        state("cursorTiming", s.status, s.error);
        if (!observing || s.status !== "live") {
          moving.clear();
          observing = s.status === "live";
          return;
        }
        const me = s.data?.find((g) => g.connection === connection);
        if (!me) return;
        const start = moving.get(me.move_id);
        if (start === undefined) return;
        moving.delete(me.move_id);
        setCursorTimes((t) => [...t.slice(-29), Math.round(now - start)]);
      });
      let last = "",
        sent = 0,
        sending = false;
      const tick = setInterval(async () => {
        const pos = key(cursor.current) + ":" + selected.current;
        if (
          sending ||
          document.hidden ||
          (pos === last && Date.now() - sent < 8000)
        )
          return;
        sending = true;
        const move_id = crypto.randomUUID();
        if (observing && pos !== last && cursor.current.x !== -1)
          moving.set(move_id, performance.now());
        try {
          await request("cursor", {
            ...cursor.current,
            tool: selected.current,
            connection,
            move_id,
          });
          sent = Date.now();
          last = pos;
        } catch {
          moving.delete(move_id);
          last = "";
        } finally {
          sending = false;
        }
      }, 80);
      const expire = setInterval(() => {
        active();
        for (const [move, t] of moving)
          if (performance.now() - t > 30000) moving.delete(move);
        for (const [edit, t] of pending.current)
          if (performance.now() - t > 30000) pending.current.delete(edit);
      }, 3000);
      const leave = () => {
        last = "";
        void request("leave", { connection }).catch(() => {});
      };
      window.addEventListener("pagehide", leave);
      let renew: number;
      async function refresh() {
        try {
          const next: Seals = await request("live");
          if (stopped) return;
          await Promise.all([
            data.renew(next.tiles),
            timing.renew(next.tiles),
            settings.renew(next.city),
            presence.renew(next.guests),
            moves.renew(next.guests),
          ]);
          schedule(next);
        } catch {
          if (!stopped) renew = window.setTimeout(refresh, 5000);
        }
      }
      function schedule(q: Seals) {
        renew = window.setTimeout(
          refresh,
          Math.max(5000, q.tiles.expiresAt - Date.now() - 30000),
        );
      }
      schedule(sealed);
      cleanup.push(() => {
        clearTimeout(renew);
        clearInterval(expire);
        clearInterval(tick);
        window.removeEventListener("pagehide", leave);
        leave();
      });
    }
    start().catch(report);
    return () => {
      stopped = true;
      cleanup.reverse().forEach((fn) => fn());
    };
  }, [connection]);
  async function profile(p: Player) {
    try {
      await request("profile", p);
      setPlayer(p);
      localStorage.setItem("builder", JSON.stringify(p));
    } catch (e) {
      report(e as Error);
    }
  }
  async function place(pos: Cell, building: Kind | "Erase") {
    if (status !== "live") return;
    const edit_id = crypto.randomUUID();
    if (building !== "Erase") pending.current.set(edit_id, performance.now());
    try {
      await request("tile", { ...pos, building, edit_id });
    } catch (e) {
      pending.current.delete(edit_id);
      report(e as Error);
    }
  }
  return {
    player,
    profile,
    cursors: guests,
    cursorSql,
    cursorTimes,
    connection,
    guests: guests.filter((g) => g.connection !== connection),
    city,
    tiles,
    changed,
    sql,
    times,
    status,
    place,
    cursor,
    error,
    setError,
    toggle: () => request("light").catch(report),
  };
}
