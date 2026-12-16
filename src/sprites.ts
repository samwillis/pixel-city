import type { Kind } from "./buildings";
type Point = [number, number];
const ink = "#292341",
  ivory = "#fff5cc",
  butter = "#ffd27c",
  coral = "#fa694a",
  wine = "#9d354e",
  shade = "#704265",
  grass = "#a6dc59",
  leaf = "#49ad58",
  pine = "#25705b";
export function sprite(
  kind: Kind | "Grass",
  flag: string,
  night = false,
  mask = 0,
) {
  const glass = night ? "#ffb02d" : "#417398",
    sky = night ? "#fff699" : "#91e3ea";
  const ground = kind === "Grass";

  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 80;
  const ctx = canvas.getContext("2d")!;
  function dot(x: number, y: number, c: string, w = 1, h = 1) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  // Rasterise on the sprite grid, including the two-pixel isometric steps.
  function line([x, y]: Point, [a, b]: Point, c: string) {
    const n = Math.max(Math.abs(a - x), Math.abs(b - y));
    for (let i = 0; i <= n; i++)
      dot(
        Math.floor(x + ((a - x) * i) / n),
        Math.floor(y + ((b - y) * i) / n),
        c,
      );
  }
  function poly(c: string, p: Point[], edge = ink) {
    for (let y = 0; y < 80; y++) {
      const ends: number[] = [];
      p.forEach(([x1, y1], i) => {
        const [x2, y2] = p[(i + 1) % p.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
          ends.push(Math.floor(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1)));
      });
      if (ends.length)
        dot(Math.min(...ends), y, c, Math.max(...ends) - Math.min(...ends) + 1);
    }
    p.forEach((v, i) => line(v, p[(i + 1) % p.length], edge));
  }
  function stamp(x: number, y: number, rows: string[], palette: string[]) {
    rows.forEach((r, j) =>
      [...r].forEach((s, i) => {
        if (s !== ".") dot(x + i, y + j, palette[+s]);
      }),
    );
  }
  function bush(x: number, y: number) {
    stamp(
      x,
      y,
      [
        "...00....",
        "..01100..",
        ".0122110.",
        "012213210",
        "011332310",
        "03333330.",
        ".000000..",
      ],
      [ink, leaf, grass, pine],
    );
  }
  function banner(x: number, y: number) {
    dot(x, y, ink, 1, 14);
    dot(x - 1, y, ink, 3, 2);
    dot(x, y, ivory);
    stamp(
      x + 1,
      y + 1,
      [
        "00000....",
        "011110000",
        "021111110",
        "011111110",
        "011111110",
        "000001110",
        ".....0000",
      ],
      [ink, flag, ivory],
    );
  }
  function wall(
    x: number,
    y: number,
    w: number,
    h: number,
    s: number,
    c: string,
    border = ink,
  ) {
    poly(
      c,
      [
        [x, y],
        [x + w, y + (s * w) / 2],
        [x + w, y + (s * w) / 2 - h],
        [x, y - h],
      ],
      border,
    );
  }
  function pane(x: number, y: number, s: number) {
    wall(x, y, 6, 7, s, glass);
    dot(x + 1, y - 5, sky, 2, 2);
    dot(x + 1, y - 5, ivory);
    dot(x + 3, y - 6 + s, ink, 1, 6);
    line([x, y + 1], [x + 6, y + 1 + 3 * s], s === 1 ? ivory : butter);
  }
  function roof(y: number, r: number, c: string) {
    poly(c, [
      [32 - r, y],
      [32, y - r / 2],
      [32 + r, y],
      [32, y + r / 2],
    ]);
  }
  wall(0, 62, 32, 4, 1, "#af7149");
  wall(32, 78, 30, 4, -1, shade);
  poly(
    ground && mask % 2 ? "#a0d454" : grass,
    [
      [0, 58],
      [32, 42],
      [63, 58],
      [32, 74],
    ],
    ground || kind === "Road" ? "#80bf56" : ink,
  );
  if (ground) {
    for (let i = 0; i < 4; i++) {
      const x = 13 + ((mask * 5 + i * 19) % 37),
        y = 52 + ((mask * 7 + i * 9) % 12);
      dot(x, y, i % 2 ? "#87c653" : "#c7ea68", 2);
      if (mask % 5 === 0) dot(x + 1, y - 1, ivory);
    }
  } else if (kind === "Road") {
    // Per-pixel inverse projection gives adjacent road segments the same width.
    for (let y = -16; y <= 16; y++)
      for (let x = -32; x < 32; x++) {
        const u = x + 2 * y,
          v = 2 * y - x;
        if (Math.max(Math.abs(u), Math.abs(v)) > 32) continue;
        const a = !!(mask & (u > 0 ? 1 : 2)),
          b = !!(mask & (v > 0 ? 4 : 8));
        const d = Math.min(
          a ? Math.abs(v) : 40,
          b ? Math.abs(u) : 40,
          Math.max(Math.abs(u), Math.abs(v)),
        );
        if (d <= 21)
          dot(
            x + 32,
            y + 58,
            d > 19
              ? ink
              : d > 16
                ? "#d9c4ad"
                : d <= 1 && Math.max(Math.abs(u), Math.abs(v)) % 16 < 8
                  ? butter
                  : "#64607b",
          );
      }
  } else {
    line([2, 58], [32, 73], "#e4f97a");
    poly(
      leaf,
      [
        [30, 68],
        [52, 55],
        [59, 58],
        [36, 70],
      ],
      leaf,
    );
    for (const [x, y] of [
      [6, 58],
      [10, 60],
      [24, 66],
      [37, 68],
      [49, 63],
      [52, 60],
      [18, 65],
    ]) {
      dot(x, y, leaf, 2);
      dot(x + 1, y - 1, ivory);
    }
    if (kind === "Park" || kind === "Tree") {
      function tree(x: number, y: number) {
        wall(x - 2, y, 4, 13, 1, shade);
        stamp(
          x - 6,
          y - 22,
          [
            ".....000.....",
            "....01110....",
            "...0112210...",
            "..011222210..",
            "..012221110..",
            ".01222113310.",
            ".01111133110.",
            "0112211113310",
            "0122111333310",
            "0111113333310",
            "0133333311100",
            "0311111113330",
            "003333333330.",
            "..000000000..",
          ],
          [ink, leaf, grass, pine],
        );
      }
      if (kind === "Tree") {
        tree(30, 52);
        tree(43, 59);
        tree(21, 61);
        bush(29, 61);
      } else {
        tree(22, 54);
        tree(36, 50);
        roof(59, 14, ivory);
        roof(59, 10, "#4cbbea");
        dot(31, 49, sky, 2, 11);
        dot(30, 48, ivory, 4, 2);
        dot(29, 55, ivory, 6);
        bush(40, 59);
        bush(15, 57);
      }
    } else if (kind === "Cottage") {
      wall(12, 59, 20, 16, 1, butter);
      wall(32, 69, 20, 16, -1, "#d08160");
      poly(
        ivory,
        [
          [12, 43],
          [22, 33],
          [32, 53],
        ],
        ivory,
      );
      pane(14, 55, 1);
      pane(35, 62, -1);
      pane(44, 58, -1);
      wall(23, 64, 6, 10, 1, shade);
      dot(27, 62, butter);
      line([22, 65], [29, 68], ivory);
      line([21, 66], [28, 69], shade);
      poly(wine, [
        [8, 42],
        [22, 28],
        [44, 17],
        [30, 31],
      ]);
      poly(coral, [
        [22, 28],
        [44, 17],
        [56, 41],
        [34, 52],
      ]);
      for (let i = 0; i < 5; i++) {
        const x = 24 + i * 2,
          y = 30 + i * 4;
        line([x, y], [x + 20, y - 10], "#dc4146");
        for (let j = 0; j < 3; j++)
          dot(
            x + 2 + j * 6 + (i % 2) * 2,
            y - 2 - j * 3 - (i % 2),
            "#ffa055",
            3,
          );
      }
      line([23, 28], [43, 18], butter);
      poly(wine, [
        [8, 42],
        [22, 28],
        [34, 52],
        [34, 55],
        [22, 33],
        [8, 46],
      ]);
      line([9, 42], [22, 29], coral);
      wall(34, 55, 22, 3, -1, wine);
      wall(38, 31, 4, 9, 1, wine);
      wall(42, 33, 4, 9, -1, shade);
      dot(37, 21, ink, 10, 3);
      dot(38, 22, butter, 8);
      dot(20, 41, ink, 4, 4);
      dot(21, 42, sky, 2, 2);
      bush(8, 55);
      bush(15, 59);
      banner(9, 42);
    } else if (kind === "Café") {
      wall(10, 58, 22, 17, 1, ivory);
      wall(32, 69, 22, 17, -1, "#db9b67");
      wall(10, 58, 22, 3, 1, pine);
      wall(12, 56, 10, 9, 1, glass);
      wall(24, 65, 6, 12, 1, shade);
      dot(17, 51, ink, 1, 7);
      dot(13, 49, sky, 3, 2);
      dot(28, 62, butter);
      pane(35, 62, -1);
      pane(45, 57, -1);
      wall(8, 42, 24, 4, 1, leaf);
      wall(32, 54, 24, 4, -1, pine);
      roof(38, 24, ivory);
      roof(38, 18, "#e9bc8d");
      for (let i = 0; i < 6; i++) {
        const x = 10 + i * 4,
          y = 42 + i * 2,
          c = i % 2 ? ivory : "#1bc493";
        poly(
          c,
          [
            [x, y],
            [x + 4, y + 2],
            [x, y + 7],
            [x - 4, y + 5],
          ],
          c,
        );
        wall(x - 4, y + 8, 4, 3, 1, i % 2 ? butter : pine);
      }
      line([6, 47], [30, 59], ink);
      stamp(
        24,
        27,
        [
          "..0...0........",
          "...0...0.......",
          "..0...0........",
          "000000000000...",
          "01111111111000.",
          "012222222210010",
          "011111111110010",
          "01111111111000.",
          ".0111111110....",
          "..00000000.....",
          "0000000000000..",
        ],
        [ink, ivory, shade],
      );
      bush(40, 60);
      bush(47, 56);
      banner(42, 22);
    } else {
      wall(12, 59, 20, 44, 1, "#78b3de");
      wall(32, 69, 20, 44, -1, "#515693");
      wall(12, 59, 4, 44, 1, "#ffae40");
      for (const y of [27, 38, 49]) {
        pane(19, y, 1);
        pane(35, y + 2, -1);
        pane(44, y - 2, -1);
        wall(16, y + 2, 14, 2, 1, ivory);
      }
      wall(22, 64, 6, 8, 1, shade);
      dot(26, 62, butter);
      wall(10, 16, 22, 3, 1, ivory);
      wall(32, 27, 22, 3, -1, "#baa8bb");
      roof(13, 22, ivory);
      roof(13, 16, "#89839b");
      wall(21, 12, 8, 5, 1, glass);
      wall(29, 16, 8, 5, -1, shade);
      poly(ivory, [
        [21, 7],
        [29, 3],
        [37, 7],
        [29, 11],
      ]);
      banner(38, 3);
      dot(44, 54, ink, 3, 7);
      bush(40, 51);
      bush(44, 50);
      bush(42, 46);
      bush(11, 56);
    }
  }
  if (night) {
    const img = ctx.getImageData(0, 0, 64, 80),
      d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const rgb = (d[i] << 16) + (d[i + 1] << 8) + d[i + 2];
      if (
        rgb === 0xffb02d ||
        rgb === 0xfff699 ||
        rgb === parseInt(flag.slice(1), 16)
      )
        continue;
      d[i] = d[i] * 0.43 + 6;
      d[i + 1] = d[i + 1] * 0.42 + 7;
      d[i + 2] = d[i + 2] * 0.68 + 42;
    }
    ctx.putImageData(img, 0, 0);
  }
  return canvas;
}
