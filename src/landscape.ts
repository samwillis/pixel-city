import { size, type Tile } from "./buildings";

function hash(x: number, y: number) {
  const z = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  return Math.imul(z ^ (z >>> 13), 1274126177) >>> 0;
}

// Paint only diamonds whose 3×3 neighbourhood changed. The cache holds
// colour pixels, never map state. A missing tile always means grass.
let cache: {
  canvas: HTMLCanvasElement;
  img: ImageData;
  signatures: number[];
  night: boolean;
};
export function landscape(tiles: Tile[], night: boolean) {
  if (!cache || cache.night !== night) {
    const canvas = document.createElement("canvas");
    canvas.width = 64 * size;
    canvas.height = 32 * size + 5;
    cache = {
      canvas,
      img: new ImageData(canvas.width, canvas.height),
      signatures: [],
      night,
    };
  }
  const { canvas, signatures } = cache;
  const grid = new Uint8Array(size * size);
  for (const t of tiles)
    grid[t.x + size * t.y] =
      t.building === "Water" ? 1 : t.building === "Beach" ? 2 : 0;
  const ctx = canvas.getContext("2d")!;
  const clamp = (n: number) => Math.max(0, Math.min(size - 1, n));
  const changed: number[] = [];
  for (let j = 0; j < grid.length; j++) {
    const x = j % size,
      y = Math.floor(j / size);
    let mask = 0;
    for (let b = -1; b <= 1; b++)
      for (let a = -1; a <= 1; a++)
        mask = mask * 4 + grid[clamp(x + a) + size * clamp(y + b)];
    if (signatures[j] !== mask) {
      changed.push(j);
      signatures[j] = mask;
    }
  }
  if (!changed.length) return canvas;
  const img = cache.img;
  const pixels = img.data;
  function paint(i: number, c: number) {
    const r = c >> 16,
      g = (c >> 8) & 255,
      b = c & 255;
    pixels[i] = night ? r * 0.43 + 6 : r;
    pixels[i + 1] = night ? g * 0.42 + 7 : g;
    pixels[i + 2] = night ? b * 0.68 + 42 : b;
    pixels[i + 3] = 255;
  }
  for (const j of changed) {
    const x = j % size,
      y = Math.floor(j / size);
    for (let v = -16; v < 16; v++)
      for (let u = -32; u < 32; u++) {
        const dx = (2 * v + u) / 64,
          dy = (2 * v - u) / 64;
        if (dx < -0.5 || dx >= 0.5 || dy < -0.5 || dy >= 0.5) continue;
        const a = Math.abs(dx),
          b = Math.abs(dy);
        const nx = clamp(x + Math.sign(dx)),
          ny = clamp(y + Math.sign(dy));
        // Bilinear weights round the corners without moving any tile centre.
        const weight = (type: number) =>
          +(grid[j] === type) * (1 - a) * (1 - b) +
          +(grid[nx + size * y] === type) * a * (1 - b) +
          +(grid[x + size * ny] === type) * (1 - a) * b +
          +(grid[nx + size * ny] === type) * a * b;
        const px = (x - y + size) * 32 + u,
          py = (x + y + 1) * 16 + v;
        const i = (py * canvas.width + px) * 4;
        const noise =
          0.022 * Math.sin(px * 0.12 + py * 0.19) +
          0.014 * Math.sin(px * 0.43 - py * 0.35);
        const water = weight(1) + noise,
          sand = weight(2) - noise;
        const grit = hash(px, py) % 163;
        const edge = Math.max(a, b) >= 0.484;
        const rim =
          (x === size - 1 && dx >= 0.46875) ||
          (y === size - 1 && dy >= 0.46875);
        let c: number;
        if (water > 0.5) {
          const ripple = hash(Math.floor(px / 7), py) % 200;
          c =
            water < 0.56
              ? 0xe1ffff
              : water < 0.69
                ? 0x85f0e5
                : water < 0.84
                  ? 0x50d8df
                  : ripple < 3
                    ? 0xc6ffff
                    : ripple === 4
                      ? 0x279dcc
                      : edge
                        ? 0x3db5d8
                        : 0x40b9df;
          if (rim || (x === 0 && dx < -0.47) || (y === 0 && dy < -0.47))
            c = 0x9ae8ea;
        } else if (sand > 0.05 && sand + water > 0.5) {
          c =
            water > 0.35
              ? 0xfff4bb
              : water > 0.21
                ? 0xf1bd74
                : grit < 3
                  ? 0xe6ac62
                  : grit > 159
                    ? 0xfff5c4
                    : edge
                      ? 0xf8d180
                      : 0xffdb88;
        } else {
          c =
            water > 0.44
              ? 0x487c59
              : water > 0.34
                ? 0x75b344
                : sand > 0.4
                  ? 0x92c94c
                  : edge
                    ? 0x80bf56
                    : grit === 0
                      ? 0xc9ea6f
                      : (x + y) % 2
                        ? 0xa0d454
                        : 0xa6dc59;
        }
        if (rim)
          for (let z = 1; z <= 4; z++) {
            const side = i + canvas.width * 4 * z;
            if (water > 0.5) pixels[side + 3] = 0;
            else
              paint(
                side,
                z === 4 ? 0x292341 : dx >= 0.46875 ? 0x704265 : 0xaf7149,
              );
          }
        paint(i, c);
      }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
