import {
  key,
  type Cell,
  type Tile,
  type Kind,
  colors,
  size,
} from "./buildings";
import { sprite } from "./sprites";
import { landscape } from "./landscape";
const cache = new Map<string, HTMLCanvasElement>();
export function art(
  kind: Kind | "Grass",
  color: string,
  night = false,
  mask = 0,
) {
  const tag = [kind, color, night, mask].join();
  if (!cache.has(tag)) cache.set(tag, sprite(kind, color, night, mask));
  return cache.get(tag)!;
}
export const project = ({ x, y }: Cell, n: number) => ({
  x: (x - y) * 32,
  y: (x + y - n + 1) * 16,
});
export function pick(x: number, y: number, n: number) {
  const a = x / 64,
    b = y / 32 + (n - 1) / 2;
  const cell = { x: Math.round(b + a), y: Math.round(b - a) };
  return Object.values(cell).every((v) => v >= 0 && v < n) ? cell : null;
}
// Inspect and erase visible roofs as well as footprints, front to back.
export function pickSprite(x: number, y: number, tiles: Tile[]) {
  let front: Cell | null = null;
  for (const tile of tiles) {
    if (tile.building === "Beach" || tile.building === "Water") continue;
    if (front && front.x + front.y >= tile.x + tile.y) continue;
    const p = project(tile, size);
    const u = Math.floor(x - p.x + 32),
      v = Math.floor(y - p.y + 58);
    if (u < 0 || u >= 64 || v < 0 || v >= 75) continue;
    if (
      art(tile.building, tile.color).getContext("2d")!.getImageData(u, v, 1, 1)
        .data[3]
    ) {
      front = { x: tile.x, y: tile.y };
    }
  }
  return front;
}
export function draw(
  ctx: CanvasRenderingContext2D,
  n: number,
  tiles: Tile[],
  night: boolean,
  zoom: number,
  origin: Cell,
  preview?: Cell & { building: Kind | "Erase"; color: string },
) {
  const { width, height } = ctx.canvas;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);
  if (n === size) {
    const base = landscape(tiles, night);
    ctx.drawImage(
      base,
      origin.x - 32 * n * zoom,
      origin.y - 16 * n * zoom,
      base.width * zoom,
      base.height * zoom,
    );
  }
  const map = new Map(tiles.map((t) => [key(t), t]));
  for (let layer = 0; layer < 2 * n - 1; layer++) {
    for (let x = Math.max(0, layer - n + 1); x <= Math.min(layer, n - 1); x++) {
      const y = layer - x;
      const pos = project({ x, y }, n);
      const left = origin.x + (pos.x - 32) * zoom,
        top = origin.y + (pos.y - 58) * zoom;
      if (
        left > width ||
        top > height ||
        left + 64 * zoom < 0 ||
        top + 80 * zoom < 0
      )
        continue;
      const tile = map.get(key({ x, y }));
      let mask = 0;
      if (tile?.building === "Road") {
        for (const [dx, dy, bit] of [
          [1, 0, 1],
          [-1, 0, 2],
          [0, 1, 4],
          [0, -1, 8],
        ]) {
          if (map.get(key({ x: x + dx, y: y + dy }))?.building === "Road")
            mask |= bit;
        }
        if (!mask) mask = 3;
      } else if (!tile && n !== size) mask = (x * 13 + y * 7 + x * y * 2) % 30;
      const here = x === preview?.x && y === preview.y;
      const placing =
        here &&
        preview.building !== "Erase" &&
        (!tile ||
          ["Water", "Beach", "Pines", "Tree", "Blossom"].includes(
            tile.building,
          )) &&
        preview.building !== tile?.building;
      const ground = n === size ? undefined : "Grass";
      const kind = tile?.building ?? ground;
      if (kind && kind !== "Beach" && kind !== "Water" && !placing)
        ctx.drawImage(
          art(
            kind,
            n === size && ["Tree", "Pines", "Blossom"].includes(kind)
              ? ""
              : (tile?.color ?? ""),
            night,
            mask,
          ),
          left,
          top,
          64 * zoom,
          80 * zoom,
        );
      if (placing && preview.building !== "Erase") {
        ctx.globalAlpha = 0.62;
        ctx.drawImage(
          art(preview.building, preview.color, night, 3),
          left,
          top,
          64 * zoom,
          80 * zoom,
        );
        ctx.globalAlpha = 1;
      }
    }
  }
  if (preview) {
    const p = project(preview, n);
    ctx.beginPath();
    for (const [dx, dy] of [
      [0, -16],
      [32, 0],
      [0, 16],
      [-32, 0],
    ])
      ctx.lineTo(origin.x + (p.x + dx) * zoom, origin.y + (p.y + dy) * zoom);
    ctx.closePath();
    ctx.strokeStyle = preview.building === "Erase" ? "#ff4976" : "#fff";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}
const layout = [
  "..T.T..",
  ".AH.HAT",
  "T.C.TH.",
  ".......",
  ".HT.CHT",
  "THP.HT.",
  "..T..T.",
];
export const sample: Tile[] = layout.flatMap((row, y) =>
  [...row].flatMap((c, x) => {
    const kind =
      (
        {
          T: "Tree",
          C: "Café",
          H: "Cottage",
          A: "Apartments",
          P: "Park",
        } as Record<string, Kind>
      )[c] ?? (x === 3 || y === 3 ? "Road" : null);
    return kind
      ? [
          {
            x,
            y,
            name: "",
            color: colors[(x + y * 3) % 6],
            building: kind,
            edit_id: key({ x, y }),
          },
        ]
      : [];
  }),
);
