import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Scan, MousePointer2 } from "lucide-react";
import { art, draw, pick, project, pickSprite } from "./map";
import {
  natureColor,
  brush,
  key,
  size,
  kinds,
  type Cell,
  type Tool,
  type Guest,
} from "./buildings";
import type { useCity } from "./live";
export type { Tool } from "./buildings";
function Ghost({
  guest,
  zoom,
  night,
  ox,
  oy,
}: {
  guest: Guest;
  zoom: number;
  night: boolean;
  ox: number;
  oy: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { tool, color } = guest;
  const kind =
    tool && tool !== "Move" && tool !== "Erase" && kinds.includes(tool)
      ? tool
      : null;
  useEffect(() => {
    if (!kind || !ref.current) return;
    const ctx = ref.current.getContext("2d")!;
    ctx.clearRect(0, 0, 64, 80);
    ctx.drawImage(art(kind, color, night, kind === "Road" ? 3 : 0), 0, 0);
  }, [kind, color, night]);
  if (!kind) return null;
  const p = project({ x: Math.round(guest.x), y: Math.round(guest.y) }, size);
  return (
    <canvas
      ref={ref}
      className="ghost"
      aria-label={guest.name + " previewing " + kind}
      width={64}
      height={80}
      style={{
        left: ox + (p.x - 32) * zoom,
        top: oy + (p.y - 58) * zoom,
        width: 64 * zoom,
        height: 80 * zoom,
        filter: "drop-shadow(0 2px 0 " + color + ")",
      }}
    />
  );
}
export type Live = ReturnType<typeof useCity>;
type Gesture = {
  start: Cell;
  pan: Cell;
  drag: boolean;
  paint: boolean;
  last?: Cell;
  cells: Set<string>;
};
export function Board({
  live,
  tool,
  pin,
}: {
  live: Live;
  tool: Tool;
  pin: (id: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [{ w, h }, resize] = useState({ w: 0, h: 0 });
  const [pan, move] = useState({ x: 0, y: 0 });
  const [level, setLevel] = useState(1);
  const [hover, point] = useState<Cell | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const { tiles, city, player, cursor } = live;
  const zoom = [0.5, 1, 2, 3, 4][level];
  const ox = Math.round(w / 2 + pan.x),
    oy = Math.round(h / 2 + pan.y - 14);
  function clamp(x: number, y: number) {
    const a = 32 * size * zoom,
      b = a / 2;
    move({ x: Math.max(-a, Math.min(a, x)), y: Math.max(-b, Math.min(b, y)) });
  }
  function change(delta: number) {
    const next = Math.min(4, Math.max(0, level + delta));
    const factor = [0.5, 1, 2, 3, 4][next] / zoom;
    move({ x: pan.x * factor, y: pan.y * factor });
    setLevel(next);
  }
  useEffect(() => {
    const el = ref.current!;
    const observer = new ResizeObserver(() =>
      resize({ w: el.clientWidth, h: el.clientHeight }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    draw(
      ctx,
      size,
      tiles,
      !!city?.night,
      zoom,
      { x: ox, y: oy },
      hover && tool !== "Move"
        ? { ...hover, building: tool, color: player.color }
        : undefined,
    );
  }, [tiles, city?.night, zoom, ox, oy, w, h, hover, tool, player.color]);
  function at(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const a = (e.clientX - rect.left - ox) / zoom,
      b = (e.clientY - rect.top - oy) / zoom;
    const selected =
      tool === "Move" || tool === "Erase" ? pickSprite(a, b, tiles) : null;
    const cell = selected ?? pick(a, b, size);
    const mid = b / 32 + (size - 1) / 2;
    cursor.current = pick(a, b, size)
      ? { x: +(mid + a / 64).toFixed(2), y: +(mid - a / 64).toFixed(2) }
      : { x: -1, y: -1 };
    point((old) => (old?.x === cell?.x && old?.y === cell?.y ? old : cell));
    return cell;
  }
  function paint(cell: Cell, g: Gesture) {
    if (tool === "Move") return;
    // Fill gaps when pointer events skip cells, keeping painted strokes connected.
    const pos = { ...(g.last ?? cell) };
    for (;;) {
      if (!g.cells.has(key(pos))) {
        g.cells.add(key(pos));
        void live.place({ ...pos }, tool);
      }
      const dx = cell.x - pos.x,
        dy = cell.y - pos.y;
      if (!dx && !dy) break;
      if (Math.abs(dx) > Math.abs(dy)) pos.x += Math.sign(dx);
      else pos.y += Math.sign(dy);
    }
    g.last = cell;
    pin(key(cell));
  }
  const tile = hover && tiles.find((t) => key(t) === key(hover));
  const pos = hover && project(hover, size);
  const wheel = useRef(0);
  return (
    <>
      <canvas
        ref={ref}
        width={w}
        height={h}
        className={"board " + (tool === "Move" ? "move" : "")}
        aria-label="City grid"
        onContextMenu={(e) => e.preventDefault()}
        onWheel={(e) => {
          if (Date.now() - wheel.current > 150) {
            change(e.deltaY < 0 ? 1 : -1);
            wheel.current = Date.now();
          }
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const cell = at(e);
          const g = (gesture.current = {
            start: { x: e.clientX, y: e.clientY },
            pan,
            drag: false,
            paint: e.button === 0 && brush(tool),
            cells: new Set<string>(),
          });
          if (cell && g.paint) paint(cell, g);
        }}
        onPointerMove={(e) => {
          if (!e.isPrimary) return;
          const g = gesture.current;
          if (g) {
            const dx = e.clientX - g.start.x,
              dy = e.clientY - g.start.y;
            if (Math.hypot(dx, dy) > 5) g.drag = true;
            if (g.drag && !g.paint) {
              cursor.current = { x: -1, y: -1 };
              clamp(g.pan.x + dx, g.pan.y + dy);
              point(null);
              return;
            }
          }
          const cell = at(e);
          if (cell && g?.paint) paint(cell, g);
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary) return;
          const g = gesture.current;
          gesture.current = null;
          if (!g || g.paint || g.drag || e.button !== 0) return;
          const cell = at(e);
          if (!cell) return;
          if (tool === "Move") pin(key(cell));
          else paint(cell, g);
        }}
        onPointerCancel={() => {
          cursor.current = { x: -1, y: -1 };
          gesture.current = null;
          point(null);
        }}
        onPointerLeave={() => {
          cursor.current = { x: -1, y: -1 };
          point(null);
        }}
      />
      {pos && tile && (
        <div
          className="tip"
          style={{
            left: Math.max(94, Math.min(w - 94, ox + pos.x * zoom)),
            top: Math.max(100, oy + (pos.y - 56) * zoom),
          }}
        >
          <i style={{ background: tile.color }} />
          {tile.color === natureColor
            ? tile.building + " · Natural terrain"
            : "Built by " + tile.name}
        </div>
      )}
      {live.guests.map((g) => {
        if (
          g.x === -1 ||
          g.y === -1 ||
          !g.tool ||
          g.tool === "Move" ||
          g.tool === "Erase"
        )
          return null;
        const cell = { x: Math.round(g.x), y: Math.round(g.y) };
        if (
          cell.x >= size ||
          cell.y >= size ||
          tiles.some((t) => key(t) === key(cell) && t.building === g.tool)
        )
          return null;
        return (
          <Ghost
            key={g.connection}
            guest={g}
            zoom={zoom}
            ox={ox}
            oy={oy}
            night={!!city?.night}
          />
        );
      })}
      {live.guests.map((g) => {
        if (g.x === -1) return null;
        const p = project(g, size);
        return (
          <div
            key={g.connection}
            className="pointer"
            style={{ left: ox + p.x * zoom, top: oy + p.y * zoom }}
          >
            <MousePointer2 fill={g.color} />
            <span style={{ background: g.color }}>
              {g.name}
              {g.tool && g.tool !== "Move" ? " · " + g.tool : ""}
            </span>
          </div>
        );
      })}
      <div className="zoom box">
        <button
          aria-label="Zoom in"
          disabled={level === 4}
          onClick={() => change(1)}
        >
          <Plus />
        </button>
        <button
          aria-label="Reset view"
          onClick={() => {
            move({ x: 0, y: 0 });
            setLevel(1);
          }}
        >
          <Scan />
        </button>
        <button
          aria-label="Zoom out"
          disabled={!level}
          onClick={() => change(-1)}
        >
          <Minus />
        </button>
      </div>
    </>
  );
}
