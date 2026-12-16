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
    // Half-height isometric edges must land on whole device pixels.
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  // Rasterise on the sprite grid, including the two-pixel isometric steps.
  function line([x, y]: Point, [a, b]: Point, c: string) {
    const n = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(a - x), Math.abs(b - y))),
    );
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
      ends.sort((a, b) => a - b);
      for (let i = 1; i < ends.length; i += 2)
        dot(ends[i - 1], y, c, ends[i] - ends[i - 1] + 1);
    }
    p.forEach((v, i) => line(v, p[(i + 1) % p.length], edge));
  }
  // Vertical pixels stay vertical. Each column follows the surface under it.
  function stamp(
    x: number,
    y: number,
    rows: string[],
    palette: string[],
    rise: (i: number) => number = () => 0,
  ) {
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v !== ".") dot(x + i, y + j + rise(i), palette[+v]);
      }),
    );
  }
  function facade(
    x: number,
    y: number,
    rows: string[],
    palette: string[],
    side: 1 | -1 = 1,
  ) {
    stamp(x, y, rows, palette, (i) => Math.floor((side * i) / 2));
  }
  // An ellipse on the ground plane, or the lip of a round object.
  function oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    c: string,
    edge = ink,
  ) {
    for (let dy = -ry; dy <= ry; dy++) {
      const r = Math.round(rx * Math.sqrt(1 - (dy / ry) ** 2));
      dot(x - r, y + dy, edge, 2 * r + 1);
      if (r > 0) dot(x - r + 1, y + dy, c, 2 * r - 1);
    }
    for (let dx = -rx; dx <= rx; dx++) {
      const h = Math.round(ry * Math.sqrt(1 - (dx / rx) ** 2));
      dot(x + dx, y - h, edge);
      dot(x + dx, y + h, edge);
    }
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
  // The rear seam runs from (8,41) to the shared roof corner (32,53).
  // Derive the leading edge and valance from that seam for every shop.
  function awning(color: string, shadow: string, flat = false) {
    const depth = flat ? 2 : 4,
      drop = flat ? 1 : 5;
    const seam = (i: number, front = false): Point => [
      8 + 4 * i - (front ? depth : 0),
      41 + 2 * i + (front ? drop : 0),
    ];
    const [x, y] = seam(6, true);
    poly(shadow, [seam(6), [32, y + 3 - depth / 2], [x, y + 3], [x, y]]);
    for (let i = 0; i < 6; i++) {
      const c = !flat && i % 2 ? ivory : color;
      poly(c, [seam(i), seam(i + 1), seam(i + 1, true), seam(i, true)], c);
    }
    const [left, top] = seam(0, true);
    for (let i = 0; i < 24; i++) {
      const pale = !flat && Math.floor(i / 4) % 2;
      dot(
        left + i,
        top + Math.floor(i / 2) + 1,
        flat ? color : pale ? butter : shadow,
        1,
        2,
      );
    }
    line(seam(0), seam(6), ink);
    for (const i of [0, 6]) line(seam(i), seam(i, true), ink);
    line([left, top], [x, y], ink);
    line([left, top + 3], [x, y + 3], ink);
    dot(left, top, ink, 1, 4);
    dot(x, y, ink, 1, 4);
    if (kind === "Bookshop") line([left + 2, top + 2], [x - 2, y], ivory);
    if (kind === "Diner")
      for (let i = 2; i < 24; i += 4)
        dot(left + i, top + 1 + i / 2, night ? sky : butter, 2);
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
  if (kind === "Water" || kind === "Beach") {
    const sea = kind === "Water";
    roof(58, 30, sea ? "#40b9df" : "#ffdb88");
    for (const [x, y] of [
      [17, 57],
      [33, 50],
      [42, 59],
      [26, 64],
    ]) {
      dot(x, y, sea ? "#85f0e5" : "#e6ac62", sea ? 8 : 3, 2);
      dot(x + 2, y - 1, ivory, sea ? 4 : 2);
    }
  } else if (ground) {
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
        if (d > 17 && d < 20 && Math.max(Math.abs(u), Math.abs(v)) % 12 < 2) {
          dot(x + 32, y + 58, "#897e83");
          continue;
        }
        if (d > 7 && d < 16 && (x * 13 + y * 7) % 53 === 0) {
          dot(x + 32, y + 58, "#827991");
          continue;
        }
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
    // Natural growth sits directly on the terrain without a raised tile.
    if (!flag && (kind === "Tree" || kind === "Blossom" || kind === "Pines"))
      ctx.clearRect(0, 0, 64, 80);
    if (kind === "Park" || kind === "Tree") {
      function tree(x: number, y: number) {
        oval(x + 3, y, 8, 3, leaf, leaf);
        dot(x - 3, y, pine, 9, 2);
        dot(x + 3, y + 1, leaf, 6, 1);
        wall(x - 2, y, 4, 13, 1, shade);
        dot(x - 1, y - 7, "#c58244", 1, 7);
        line([x + 1, y - 6], [x + 5, y - 10], ink);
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
        tree(30, 50);
        bush(12, 51);
        tree(43, 59);
        tree(21, 61);
        bush(29, 61);
        for (const [x, y] of [
          [13, 57],
          [27, 64],
          [39, 63],
          [46, 54],
        ]) {
          dot(x, y, leaf, 1, 3);
          dot(x - 1, y, coral, 3);
        }
      } else {
        roof(58, 25, "#d8b880");
        roof(58, 21, grass);
        tree(18, 54);
        tree(40, 50);
        oval(32, 61, 13, 6, shade);
        oval(32, 59, 13, 6, ivory);
        oval(32, 59, 10, 4, "#4cbbea");
        oval(32, 59, 4, 2, "#1a88af", "#1a88af");
        dot(30, 50, shade, 5, 10);
        dot(31, 51, ivory, 2, 8);
        oval(32, 50, 7, 3, shade);
        oval(32, 49, 7, 3, ivory);
        oval(32, 49, 5, 2, "#66dbed", "#66dbed");
        dot(32, 42, ivory, 1, 8);
        for (const s of [-1, 1]) {
          for (let j = 0; j < 5; j++)
            dot(32 + s * j, 44 - j + (j * j) / 2, "#a7f9ff", 1, 2);
          dot(32 + 6 * s, 50, "#a7f9ff", 1, 9);
          dot(31 + 6 * s, 59, ivory, 3);
        }
        wall(42, 53, 7, 4, 1, shade);
        wall(40, 55, 7, 2, 1, butter);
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
      wall(37, 22, 5, 2, 1, butter);
      wall(42, 24.5, 5, 2, -1, wine);
      poly(shade, [
        [37, 20],
        [42, 17.5],
        [47, 20],
        [42, 22.5],
      ]);
      facade(20, 40, ["0000", "0110", "0110", "0000"], [ink, sky]);
      bush(8, 55);
      bush(15, 59);
      dot(40, 23, coral, 2);
      dot(42, 26, butter, 2);
      dot(17, 59, "#ff87b2", 2);
      dot(13, 60, butter, 2);
      line([23, 67], [27, 69], ivory);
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
      wall(8, 41, 24, 3, 1, leaf);
      wall(32, 53, 24, 3, -1, pine);
      roof(38, 24, ivory);
      roof(38, 18, "#e9bc8d");
      awning("#1bc493", pine);
      oval(31, 39, 10, 4, ivory);
      oval(39, 34, 4, 4, ivory);
      oval(39, 34, 2, 2, "#db9b67");
      for (let dx = -7; dx <= 7; dx++) {
        const h = 9 - Math.floor((dx * dx) / 9);
        dot(31 + dx, 31, ink, 1, h + 1);
        if (h > 4) dot(31 + dx, 31, dx < 0 ? ivory : "#d9af96", 1, h);
      }
      oval(31, 30, 7, 3, shade);
      dot(28, 29, butter, 4);
      for (const x of [28, 33]) {
        dot(x, 23, shade, 1, 3);
        dot(x + 1, 21, shade, 1, 2);
      }
      bush(40, 60);
      bush(47, 56);
      dot(17, 54, ink, 1, 6);
      dot(21, 56, ivory, 2);
      line([13, 55], [21, 59], butter);
      dot(46, 56, coral, 2);
      banner(42, 22);
    } else if (kind === "Apartments") {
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
      facade(23, 57, ["00000", "01110", "01110", "01110"], [shade, sky]);
      line([22, 65], [28, 68], ivory);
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
      for (const y of [27, 38, 49]) {
        wall(17, y, 5, 3, 1, pine);
        facade(18, y - 3, ["0000", "0000"], [leaf]);
        dot(19, y - 3, coral, 2);
      }
      for (let i = 0; i < 3; i++)
        line([24 + i * 2, 6 + i], [29 + i * 2, 4 + i], shade);
      dot(26, 62, butter);
      banner(38, 3);
      dot(44, 54, ink, 3, 7);
      bush(40, 51);
      bush(44, 50);
      bush(42, 46);
      bush(11, 56);
    } else {
      const blue = "#558cdc",
        pink = "#ff87b2",
        lilac = "#b39aff",
        orange = "#f9913f",
        tan = "#d78853",
        water = "#43bfe2";
      // Join elliptical courses with vertical strips. Taper each successive
      // course independently while keeping the light on the left.
      function roundSection(
        y: number,
        r: number,
        top: number,
        tr: number,
        light: string,
        mid: string,
        dark: string,
      ) {
        for (let dx = -r; dx <= r; dx++) {
          const d = Math.abs(dx);
          const base = y + Math.round(Math.sqrt(r * r - d * d) / 2);
          const start =
            d <= tr
              ? top + Math.round(Math.sqrt(tr * tr - d * d) / 2)
              : top + Math.floor(((y - top) * (d - tr)) / (r - tr));
          dot(32 + dx, start, ink, 1, base - start + 1);
          if (d === r) continue;
          for (let row = start + (d > tr ? 1 : 0); row < base; row++) {
            const width = tr + ((r - tr) * Math.max(0, row - top)) / (y - top);
            dot(
              32 + dx,
              row,
              dx < -0.4 * width ? light : dx < 0.32 * width ? mid : dark,
            );
          }
        }
        if (tr < r)
          for (const side of [-1, 1])
            line([32 + side * r, y], [32 + side * tr, top], ink);
      }
      function block(
        x: number,
        y: number,
        r: number,
        h: number,
        front: string,
        side: string,
        top: string,
      ) {
        wall(x - r, y - r / 2, r, h, 1, front);
        wall(x, y, r, h, -1, side);
        poly(top, [
          [x - r, y - r / 2 - h],
          [x, y - r - h],
          [x + r, y - r / 2 - h],
          [x, y - h],
        ]);
      }
      function cap(x: number, y: number, r: number, h: number, c: string) {
        poly(c, [
          [x - r, y - r / 2],
          [x, y - r - h],
          [x + r, y - r / 2],
          [x, y],
        ]);
        const shadow = c === blue ? "#405287" : c === pine ? "#194560" : wine;
        poly(shadow, [
          [x, y],
          [x, y - r - h],
          [x + r, y - r / 2],
        ]);
        line([x - r + 2, y - r / 2], [x, y - r - h + 2], butter);
        line([x + 1, y - r - h + 2], [x + r - 2, y - r / 2], c);
        band(x, y - 1, r - 2, c === pine ? leaf : butter, shade);
      }
      function door(x = 23, y = 64) {
        wall(x, y, 6, 9, 1, shade);
        facade(x + 1, y - 7, ["01110", "01110", "00000"], [shade, glass]);
        line([x, y], [x + 6, y + 3], ink);
        dot(x + 4, y - 2, butter);
      }
      function fir(x: number, y: number, hue = leaf) {
        oval(x + 2, y, 8, 3, leaf, leaf);
        dot(x - 2, y - 8, ink, 5, 8);
        dot(x - 1, y - 6, tan, 2, 6);
        for (let i = 0; i < 3; i++) {
          const r = 9 - i * 2,
            t = y - 6 - i * 6;
          poly(pine, [
            [x - r, t],
            [x, t - 14],
            [x + r, t],
            [x, t + 2],
          ]);
          poly(
            hue,
            [
              [x - r + 2, t - 1],
              [x, t - 12],
              [x, t - 2],
            ],
            hue,
          );
          dot(x - 1, t - 8, grass, 1, 2);
          dot(x - 3, t - 4, grass, 2);
          dot(x + 2, t - 3, "#16475b", 2);
        }
      }
      function clock(x: number, y: number, slope: 1 | -1 = 1) {
        facade(
          x - 4,
          y - 4 - slope * 2,
          [
            "..00000..",
            ".0111110.",
            "011101110",
            "011101110",
            "011100010",
            "011111110",
            "011111110",
            ".0111110.",
            "..00000..",
          ],
          [ink, ivory],
          slope,
        );
      }
      function field() {
        roof(58, 26, tan);
        for (let i = 0; i < 5; i++) {
          const x = 11 + 5 * i,
            y = 59 + 2.5 * i;
          line([x, y], [x + 21, y - 10.5], shade);
          for (let j = 5; j >= 0; j--) {
            const u = x + 4 * j,
              v = y - 2 * j;
            dot(u, v - 3, pine, 3, 3);
            dot(u - 1, v - 4, leaf, 3, 2);
            dot(u + 2, v - 5, grass, 2, 3);
            dot(u, v - 2, i % 2 ? butter : coral, 2);
          }
        }
      }
      function shop(c: string, dark: string) {
        block(32, 69, 22, 16, ivory, dark, c);
        band(32, 67, 21, tan, shade);
        wall(12, 56, 10, 10, 1, glass);
        dot(14, 49, sky, 3, 3);
        dot(18, 51, sky, 2, 3);
        dot(17, 49, ink, 1, 10);
        line([12, 55], [22, 60], butter);
        door(24, 65);
        facade(25, 57, ["0000", "0110", "0000", "0000"], [glass, sky]);
        pane(35, 62, -1);
        pane(44, 58, -1);
        block(32, 53, 24, 3, c, dark, c);
        roof(38, 19, "#dbb295");
        band(32, 49, 22, ivory, tan);
        awning(c, dark, kind === "Diner" || kind === "Bookshop");
        if (kind !== "Bookshop") banner(45, 23);
      }

      // Small repeating details stay aligned to the two-to-one facade grid.
      function slit(
        x: number,
        y: number,
        h = 6,
        side: 1 | -1 = x < 32 ? 1 : -1,
      ) {
        facade(
          x - 1,
          y - side,
          [
            ".00.",
            "0110",
            "0210",
            ...Array<string>(h - 3).fill("0110"),
            "0000",
            "3333",
          ],
          [ink, glass, sky, butter],
          side,
        );
      }
      function arch(x: number, y: number) {
        facade(
          x - 5,
          y - 14,
          [
            "...00000...",
            "..0111110..",
            ".011000110.",
            "01102220110",
            "01023332010",
            "01032323010",
            "01022222010",
            "01033333010",
            "01032323010",
            "01032423010",
            "01032323010",
            "01032323010",
            "00000000000",
          ],
          [ink, ivory, shade, tan, butter],
        );
      }
      function band(x: number, y: number, r: number, c: string, d: string) {
        line([x - r, y - r / 2], [x, y], c);
        line([x, y], [x + r, y - r / 2], d);
      }
      function lamp(x: number, y: number) {
        dot(x, y, ink, 1, 11);
        dot(x - 2, y - 2, ink, 5, 6);
        dot(x - 1, y - 3, ink, 3);
        dot(x - 1, y - 1, night ? sky : butter, 3, 3);
        dot(x - 1, y - 1, ivory);
        dot(x - 1, y + 10, ink, 3);
      }
      function pitched(y: number, light: string, dark: string, trim: string) {
        // Ridge runs parallel to the right-hand wall, with a triangular street gable.
        poly(trim, [
          [11, y - 9],
          [22, y - 22],
          [33, y + 1],
        ]);
        poly(dark, [
          [8, y - 8],
          [22, y - 26],
          [44, y - 37],
          [30, y - 19],
        ]);
        poly(light, [
          [22, y - 26],
          [44, y - 37],
          [57, y - 12],
          [35, y - 1],
        ]);
        for (let i = 0; i < 6; i++) {
          const x = 24 + i * 2,
            h = y - 24 + i * 4;
          line([x, h], [x + 20, h - 10], dark);
          dot(x + 4 + (i % 2) * 8, h - 3 - (i % 2) * 4, ivory, 2);
        }
        poly(dark, [
          [8, y - 8],
          [22, y - 26],
          [35, y - 1],
          [35, y + 2],
          [22, y - 20],
          [8, y - 4],
        ]);
        line([9, y - 8], [22, y - 25], ivory);
        line([22, y - 25], [43, y - 36], butter);
        wall(35, y + 2, 22, 3, -1, dark);
      }
      function floor(y: number) {
        pane(14, y - 5, 1);
        pane(23, y, 1);
        pane(35, y, -1);
        pane(44, y - 5, -1);
      }
      const silverBlue = "#ccdeec",
        slate = "#46577c";
      function ribbon(x: number, y: number, r: number, h: number) {
        for (const side of [-1, 1]) {
          wall(x + side, y - 0.5, side * (r - 2), h, -side, glass);
          for (let j = 3; j < r - 2; j += 4) {
            dot(x + side * j, y - j / 2 - h + 1, sky, 1, h - 2);
            dot(x + side * (j + 1), y - (j + 1) / 2 - h, ink, 1, h);
          }
        }
      }
      function loadingBay(x: number, y: number, w: number) {
        wall(x, y, w, 12, 1, slate);
        for (let j = 2; j < 11; j += 3)
          line([x + 1, y - j], [x + w - 1, y - j + (w - 2) / 2], silverBlue);
        wall(x - 1, y - 12.5, w + 2, 2, 1, butter);
      }
      function crate(x: number, y: number) {
        block(x, y, 6, 6, butter, tan, ivory);
        line([x - 6, y - 9], [x, y], wine);
        line([x - 6, y - 3], [x, y - 6], wine);
        line([x + 1, y - 2], [x + 5, y - 4], shade);
        line([x - 3, y - 7.5], [x + 3, y - 10.5], tan);
      }
      switch (kind) {
        case "Cabin":
        case "Barn": {
          const barn = kind === "Barn";
          block(32, 68, 20, 15, barn ? coral : tan, barn ? wine : shade, tan);
          pitched(
            53,
            barn ? "#6398ad" : leaf,
            barn ? "#394568" : pine,
            barn ? coral : tan,
          );
          if (barn) {
            wall(19, 42, 6, 5, 1, wine);
            line([19, 37], [25, 45], ivory);
            line([19, 42], [25, 40], ivory);
          } else {
            facade(
              20,
              36,
              ["0000", "0110", "0110", "0110", "0000"],
              [ink, sky],
            );
          }
          if (barn) {
            wall(16, 60, 12, 12, 1, wine);
            line([16, 48], [28, 66], ivory);
            line([16, 60], [28, 54], ivory);
            wall(35, 63, 12, 6, -1, shade);
            for (let i = 0; i < 4; i++)
              dot(36 + i * 3, 57 - Math.floor(i * 1.5), butter, 1, 5);
            line([22, 51], [22, 63], ivory);
            line([15, 46], [29, 53], ivory);
            dot(36, 58, butter, 2, 3);
            block(44, 65, 6, 5, butter, orange, ivory);
            line([41, 58], [41, 63], tan);
            line([41, 58], [47, 55], tan);
            line([46, 59], [46, 63], wine);
          } else {
            for (let y = 49; y < 60; y += 3) line([13, y], [31, y + 9], shade);
            pane(14, 55, 1);
            door();
            pane(35, 62, -1);
            pane(44, 57, -1);
            bush(46, 55);
            bush(41, 59);
            block(40, 32, 4, 11, tan, wine, ink);
            block(40, 22, 5, 2, ivory, shade, ink);
            dot(38, 25, wine, 2);
            for (const x of [12, 16, 20]) {
              dot(x, 60, tan, 2, 4);
              dot(x, 59, ink, 2);
            }
            line([11, 61], [22, 65], shade);
          }
          banner(8, 44);
          break;
        }
        case "Townhouse":
          block(32, 69, 20, 30, "#e58472", wine, ivory);
          floor(50);
          pane(14, 55, 1);
          pane(35, 62, -1);
          pane(44, 57, -1);
          block(32, 39, 22, 3, ivory, tan, shade);
          roof(25, 15, "#8a5262");
          block(43, 30, 4, 9, coral, wine, ink);
          block(43, 21, 5, 2, ivory, shade, ink);
          block(27, 29, 7, 3, ivory, shade, glass);
          band(32, 41, 19, butter, shade);
          wall(14, 50, 16, 2, 1, ivory);
          for (const x of [14, 18, 22, 26, 30])
            dot(x, 46 + (x - 14) / 2, ink, 1, 4);
          line([14, 46], [30, 54], ink);
          bush(37, 61);
          door();
          bush(12, 55);
          banner(22, 9);
          break;
        case "Villa":
          block(32, 65, 22, 12, ivory, "#dfac97", butter);
          block(32, 53, 16, 12, ivory, tan, coral);
          cap(32, 42, 18, 1, coral);
          pane(19, 43, 1);
          pane(36, 46, -1);
          wall(12, 53, 10, 8, 1, glass);
          wall(35, 61, 14, 8, -1, glass);
          for (const x of [14, 18, 37, 41, 45]) {
            const y = x < 30 ? 47 + (x - 14) / 2 : 53 - (x - 37) / 2;
            dot(x, y, sky, 2, 5);
            dot(x + 2, y - 1, ink, 1, 7);
          }
          door(24, 60);
          poly(water, [
            [29, 67],
            [43, 60],
            [49, 63],
            [35, 70],
          ]);
          band(32, 54, 22, ivory, tan);
          for (const dx of [1, 6, 11, 16, 21]) {
            dot(32 - dx, 48 - dx / 2, shade, 1, 5);
            dot(32 + dx, 48 - dx / 2, shade, 1, 5);
          }
          band(32, 48, 22, ivory, shade);
          line([34, 67], [42, 63], ivory);
          dot(53, 37, shade, 2, 19);
          stamp(
            46,
            29,
            [
              ".....000.......",
              "...001110..00..",
              "..011221000110.",
              "..0101121112210",
              "..0..011111000.",
              "..00001111110..",
              ".0111121101110.",
              "01121001100110.",
              "0100...0110.00.",
              ".0......010....",
              ".........0.....",
            ],
            [ink, leaf, grass],
          );
          banner(10, 36);
          break;
        case "Bakery":
          shop(orange, wine);
          block(40, 37, 4, 10, tan, wine, ivory);
          block(40, 27, 5, 2, ivory, shade, ink);
          block(27, 42, 6, 2, tan, shade, butter);
          for (const x of [24, 31]) dot(x, 31 + (x - 24) / 2, ink, 2, 7);
          facade(
            20,
            25,
            [
              "...0000000000...",
              ".00112112112100.",
              "0111121121121110",
              "0111211211211110",
              "0111111111111110",
              "0111111111111110",
              "0222222222222220",
              ".00000000000000.",
            ],
            [ink, butter, tan],
          );
          bush(39, 61);
          break;
        case "Grocer":
          shop(leaf, pine);
          oval(31, 39, 9, 4, pine);
          stamp(
            23,
            21,
            [
              ".......00...0000.",
              ".......00.002220.",
              "........0012210..",
              "........011100...",
              "...0000.000000...",
              "..0333303333330..",
              ".033333333333340.",
              "03335533333333440",
              "03355333333334440",
              "03353333333334440",
              "03333333333344440",
              ".033333333344440.",
              ".033333333444440.",
              "..0333333444440..",
              "..0433334444440..",
              "...04444444440...",
              "....000000000....",
            ],
            [ink, leaf, grass, coral, wine, ivory],
          );
          dot(30, 38, shade, 3, 2);
          for (let i = 0; i < 3; i++)
            block(
              36 + i * 6,
              68 - i * 3,
              4,
              4,
              tan,
              shade,
              [coral, butter, grass][i],
            );
          break;
        case "Florist":
          shop(pink, wine);
          // Small greenhouse with a ridge parallel to the side wall.
          poly("#92d7dc", [
            [16, 38],
            [24, 26],
            [32, 46],
          ]);
          poly("#5098bc", [
            [24, 26],
            [40, 18],
            [48, 38],
            [32, 46],
          ]);
          for (let i = 0; i <= 3; i++) {
            const x = 24 + i * 5,
              y = 26 - i * 2.5;
            line([x, y], [x + 8, y + 19], ivory);
          }
          line([28, 36], [44, 28], ivory);
          line([24, 26], [40, 18], ink);
          line([16, 38], [24, 26], ink);
          line([40, 18], [48, 38], ink);
          line([32, 46], [48, 38], ink);
          for (const x of [12, 39, 47])
            block(
              x,
              x === 12 ? 65 : 65 - Math.floor((x - 39) / 2),
              4,
              4,
              tan,
              wine,
              pine,
            );
          bush(34, 62);
          for (const [x, y] of [
            [23, 35],
            [12, 59],
            [39, 61],
            [47, 58],
          ]) {
            dot(x, y, pine, 2, 7);
            stamp(
              x - 3,
              y - 4,
              [
                "..000..",
                "..010..",
                "0011100",
                "0112110",
                "0011100",
                "..010..",
                "..000..",
              ],
              [ink, pink, butter],
            );
          }
          break;
        case "Bookshop":
          shop(lilac, shade);
          block(32, 49, 16, 12, "#bba2e5", shade, lilac);
          cap(32, 38, 18, 1, blue);
          pane(36, 44, -1);
          banner(32, 6);
          facade(
            18,
            31,
            [
              "00000...00000",
              "0111100011110",
              "0122110112210",
              "0111110111110",
              "0122110112210",
              "0111110111110",
              "0000113110000",
              "....00300....",
              "......3......",
            ],
            [ink, ivory, tan, coral],
          );
          for (let i = 0; i < 5; i++)
            wall(
              34 + i * 3,
              66 - i * 2,
              3,
              5 + (i % 3),
              -1,
              [wine, blue, orange, pine, lilac][i],
            );
          line([34, 66], [49, 58], tan);
          for (let i = 0; i < 5; i++) dot(35 + i * 3, 63 - i * 2, ivory);
          bush(8, 56);
          break;
        case "Diner":
          shop(coral, wine);
          oval(32, 38, 13, 5, shade);
          roundSection(36, 12, 33, 12, butter, orange, tan);
          roundSection(33, 12, 30, 12, wine, shade, ink);
          roundSection(30, 12, 28, 12, grass, leaf, pine);
          roundSection(28, 12, 26, 12, coral, coral, wine);
          roundSection(26, 12, 22, 10, butter, orange, tan);
          oval(32, 22, 10, 5, orange, orange);
          for (const [x, y] of [
            [26, 22],
            [32, 19],
            [30, 24],
            [36, 23],
            [38, 20],
            [28, 19],
          ])
            dot(x, y, ivory, 2);
          for (let x = -10; x <= 10; x++)
            dot(32 + x, 22 - Math.round(Math.sqrt(100 - x * x) / 2), ink);
          poly(
            butter,
            [
              [27, 33],
              [33, 33],
              [30, 36],
            ],
            butter,
          );

          for (let i = 0; i < 5; i++)
            wall(33 + i * 4, 68 - i * 2, 4, 3, -1, i % 2 ? ivory : ink);
          lamp(11, 50);
          break;
        case "Clinic":
          block(32, 69, 20, 27, ivory, "#91b1cf", ivory);
          pane(14, 55, 1);
          pane(35, 62, -1);
          pane(44, 57, -1);
          floor(50);
          block(32, 42, 22, 3, ivory, "#6283b1", ivory);
          door();
          wall(21, 55, 10, 2, 1, coral);
          bush(12, 55);
          bush(38, 60);
          block(32, 34, 11, 14, ivory, "#91b1cf", ivory);
          facade(
            22,
            17,
            [
              "...111...",
              "...111...",
              "...111...",
              "111111111",
              "111111111",
              "111111111",
              "...111...",
              "...111...",
              "...111...",
            ],
            [ivory, coral],
          );
          pane(34, 30, -1);
          banner(45, 16);
          break;
        case "School":
          block(32, 69, 22, 22, butter, tan, ivory);
          pane(13, 53, 1);
          band(32, 66, 21, tan, wine);
          pane(35, 61, -1);
          pane(45, 56, -1);
          band(32, 50, 21, ivory, wine);
          cap(32, 48, 24, 0, blue);
          block(32, 36, 11, 3, ivory, tan, ivory);
          block(32, 35, 11, 14, butter, tan, ivory);
          cap(32, 22, 12, 2, blue);
          clock(27, 25);
          slit(36, 23);
          arch(25, 65);
          lamp(9, 48);
          bush(36, 62);
          bush(45, 57);
          banner(32, 0);
          break;
        case "Fire station":
          block(32, 69, 22, 18, coral, wine, ivory);
          for (const x of [12, 22]) {
            wall(x, 59 + (x - 12) / 2, 8, 12, 1, shade);
            for (let y = 49; y < 58; y += 3)
              line(
                [x + 1, y + (x - 12) / 2],
                [x + 7, y + 3 + (x - 12) / 2],
                ivory,
              );
          }
          band(32, 53, 21, butter, coral);
          for (const x of [15, 25])
            facade(x, 50 + (x - 15) / 2, ["0000", "0000"], [sky]);
          block(41, 45, 10, 20, coral, wine, ivory);
          slit(45, 27);
          band(41, 27, 9, butter, shade);
          // Ladder laid across the flat roof.
          for (const x of [16, 22])
            line([x, 41 + (x - 16) / 2], [x + 13, 34.5 + (x - 16) / 2], shade);
          for (let i = 0; i < 5; i++)
            line([16 + i * 3, 41 - i * 1.5], [22 + i * 3, 44 - i * 1.5], tan);
          pane(34, 37, 1);
          pane(35, 60, -1);
          pane(44, 56, -1);
          oval(41, 20, 6, 3, shade);
          stamp(
            37,
            12,
            [
              "..00000..",
              ".0111120.",
              "013111120",
              "013111120",
              "011111220",
              "012222220",
              ".0000000.",
            ],
            [ink, coral, wine, night ? sky : ivory],
          );
          banner(12, 26);
          break;
        case "Station":
          // Arched train shed. The ribs follow the barrel vault and the
          // rails run into the two doors, perpendicular to the facade.
          block(32, 68, 22, 17, ivory, "#527498", blue);
          for (let offset = 22; offset >= 0; offset--) {
            for (let i = 0; i <= 24; i++) {
              const x = 9 + i + offset,
                y = 39 + Math.floor((i - offset) / 2);
              const rise = Math.round(Math.sqrt(144 - (i - 12) ** 2));
              const glassPanel =
                i < 6
                  ? "#b8f2ff"
                  : i < 13
                    ? "#80d5ed"
                    : i < 19
                      ? blue
                      : "#406396";
              dot(x, y - rise, ink, 1, rise + 3);
              if (i > 0 && i < 24) {
                const color =
                  offset === 0 ? (i % 4 === 0 ? ink : glass) : glassPanel;
                dot(x, y - rise + 1, color, 1, rise + 1);
              }
              if (offset > 0 && offset < 22) dot(x, y - rise, glassPanel);
            }
          }
          for (const offset of [0, 7, 14, 22]) {
            const point = (j: number): Point => [
              9 + j + offset,
              39 +
                Math.floor((j - offset) / 2) -
                Math.round(Math.sqrt(144 - (j - 12) ** 2)),
            ];
            for (let i = 0; i < 24; i++)
              line(
                point(i),
                point(i + 1),
                offset === 0 || offset === 22 ? ink : ivory,
              );
          }
          line([33, 51], [55, 40], ink);
          wall(9, 43, 24, 3, 1, blue);
          wall(33, 55, 22, 3, -1, "#34577f");
          for (const x of [12, 22]) {
            const y = 58 + (x - 12) / 2;
            for (const j of [1, 7])
              line([x + j, y + j / 2], [x + j - 6, y + j / 2 + 3], ink);
            wall(x, y, 8, 12, 1, ink);
            wall(x, y - 1, 8, 9, 1, coral);
            facade(
              x + 1,
              y - 9,
              ["000000", "001000", "001000", "001000", "222222", "022220"],
              [sky, glass, wine],
            );
            dot(x + 1, y - 2, butter);
            dot(x + 6, y + 1, butter);
          }
          clock(21, 40);
          pane(36, 62, -1);
          pane(45, 57, -1);
          lamp(53, 48);
          banner(44, 12);
          break;
        case "Library": {
          block(32, 69, 20, 24, "#bd6254", wine, ivory);
          pitched(45, wine, shade, tan);
          facade(
            18,
            29,
            [
              "0000.0000",
              "011101110",
              "011101110",
              "012101210",
              "011101110",
              "000101000",
              "...000...",
            ],
            [ink, ivory, tan],
          );
          for (const x of [14, 36, 44]) {
            const y = x === 14 ? 55 : x === 36 ? 62 : 58;
            pane(x, y, x === 14 ? 1 : -1);
            pane(x, y - 9, x === 14 ? 1 : -1);
          }
          band(32, 66, 20, butter, tan);
          arch(26, 65);
          wall(24, 51, 6, 4, 1, butter);
          line([25, 49], [29, 51], tan);
          wall(13, 58, 6, 4, 1, pine);
          facade(14, 54, ["00000", "00000"], [leaf]);
          lamp(54, 48);
          banner(7, 44);

          break;
        }

        case "Museum": {
          block(32, 69, 22, 20, shade, "#6c647d", ivory);
          for (const y of [66, 68, 70]) band(32, y, 24, ivory, tan);
          // Each column sits on the stepped plinth under the same cornice.
          for (const side of [-1, 1]) {
            for (const d of side === -1 ? [2, 19] : [2, 8, 14, 20]) {
              const x = 32 + side * d,
                y = 66 - d / 2;
              wall(x, y, side * 3, 16, -side, side < 0 ? ivory : butter);
              for (const level of [y, y - 14])
                wall(
                  x - side,
                  level + 0.5,
                  side * 5,
                  2,
                  -side,
                  side < 0 ? ivory : tan,
                );
            }
          }
          arch(21, 60);
          block(32, 51, 24, 4, ivory, tan, ivory);
          band(32, 49, 23, butter, shade);
          // Extrude the triangular pediment along the same axis as the walls.
          const ridge: Point = [20, 24],
            rear: Point = [44, 12];
          poly("#41568b", [[8, 35], ridge, rear, [32, 23]]);
          poly("#457da3", [ridge, rear, [56, 35], [32, 47]]);
          for (let j = 1; j <= 5; j++) {
            const x = 20 + j * 2,
              y = 24 + 4 * j;
            line([x, y], [x + 23, y - 11.5], "#2c476f");
            line([x + 1, y + 1], [x + 23, y - 10], "#73b9cb");
          }
          line(ridge, rear, ink);
          line([21, 25], [43, 14], butter);
          line(rear, [56, 35], ink);
          wall(32, 47, 24, 2, -1, "#355077");
          poly(ivory, [[8, 35], ridge, [32, 47]]);
          poly(
            butter,
            [
              [13, 35],
              [20, 29],
              [27, 42],
            ],
            tan,
          );
          facade(
            18,
            33,
            [".000.", "01110", "01210", "01110", ".000."],
            [shade, ivory, tan],
          );
          line([8, 35], [32, 47], ink);
          line([10, 35], [20, 26], butter);
          line([20, 25], [31, 46], butter);
          for (let i = 0; i < 3; i++) {
            const x = 14 - 2 * i,
              y = 58 + 2 * i;
            poly(
              ivory,
              [
                [x, y],
                [x + 13, y + 6.5],
                [x + 11, y + 7.5],
                [x - 2, y + 1],
              ],
              tan,
            );
            line([x - 2, y + 2], [x + 11, y + 8.5], shade);
          }
          bush(35, 62);
          bush(46, 56);
          banner(43, 0);
          break;
        }
        case "Lighthouse": {
          oval(32, 58, 17, 8, "#9993ac");
          roundSection(58, 14, 54, 14, ivory, "#baa8bb", shade);
          for (let i = 0; i < 4; i++) {
            const y = 54 - 8 * i;
            if (i % 2)
              roundSection(
                y,
                13 - i,
                y - 8,
                12 - i,
                ivory,
                "#eac6aa",
                "#a78ca5",
              );
            else roundSection(y, 13 - i, y - 8, 12 - i, coral, "#df4846", wine);
          }
          door(23, 57);
          slit(36, 43, 5);
          slit(30, 33, 5);
          oval(32, 21, 14, 7, shade);
          roundSection(24, 14, 21, 14, ivory, tan, shade);
          roundSection(21, 9, 11, 9, sky, night ? sky : butter, orange);
          for (const dx of [-8, -4, 1, 6])
            dot(
              32 + dx,
              11 + Math.round(Math.sqrt(81 - dx * dx) / 2),
              ink,
              1,
              10,
            );
          for (let dx = -14; dx <= 14; dx++) {
            const y = 21 + Math.round(Math.sqrt(196 - dx * dx) / 2);
            dot(
              32 + dx,
              y - 4,
              ink,
              1,
              dx % 4 === 0 || Math.abs(dx) === 14 ? 5 : 1,
            );
          }
          roundSection(11, 11, 4, 1, coral, "#df4846", wine);
          dot(32, 1, ink, 1, 5);
          dot(31, 1, butter, 3);
          bush(12, 57);
          bush(39, 59);
          banner(48, 43);
          break;
        }
        case "Clock tower": {
          block(32, 67, 17, 8, tan, shade, butter);
          block(32, 61, 12, 31, "#df995e", "#9a5259", ivory);
          for (const x of [23, 28, 35, 40])
            slit(x, 38 - Math.floor(Math.abs(x - 32) / 2), 11);
          for (const y of [53, 55, 35]) band(32, y, 12, butter, tan);
          block(32, 34, 15, 4, ivory, tan, butter);
          block(32, 30, 13, 14, tan, shade, ivory);
          clock(25, 19);
          clock(39, 19, -1);
          cap(32, 16, 14, 0, pine);
          band(32, 15, 12, grass, leaf);
          band(32, 57, 12, ivory, shade);
          dot(31, 0, ink, 3, 3);
          arch(25, 64);
          lamp(45, 49);
          bush(11, 55);
          banner(11, 42);

          break;
        }

        case "Castle": {
          const stone = "#fff0cf",
            grey = "#b5aec1",
            slate = "#64628b";
          function tower(x: number, y: number, h: number) {
            const eave = y - h;
            // Round masonry, with a projecting stone collar.
            for (let dx = -8; dx <= 8; dx++) {
              const arc = Math.floor(Math.sqrt(64 - dx * dx) / 2);
              const c = dx < -6 ? grey : dx < 0 ? stone : dx < 5 ? grey : slate;
              dot(x + dx, eave, ink, 1, h + arc + 1);
              if (Math.abs(dx) < 8) dot(x + dx, eave + 1, c, 1, h + arc - 1);
              dot(x + dx, eave + arc + 4, ink);
              dot(x + dx, eave + arc + 3, dx < 0 ? ivory : grey);
              dot(x + dx, eave + arc + 5, dx < 0 ? grey : slate);
            }
            if (x < 32) slit(x - 3, eave + 11, 6, 1);
            else slit(x + 3, eave + 11, 6, -1);
            dot(x - 6, eave + 20, grey, 3);
            dot(x + 2, eave + 19, slate, 2);
            for (let dx = -9; dx <= 9; dx++) {
              const top = eave - 16 + Math.floor(Math.abs(dx) * 1.8);
              const base = eave + Math.floor(Math.sqrt(81 - dx * dx) * 0.45);
              dot(x + dx, top, ink, 1, base - top + 1);
              for (let row = top + 2; row < base; row++) {
                const t = dx / (row - eave + 17);
                dot(
                  x + dx,
                  row,
                  t < -0.32
                    ? "#92e5ff"
                    : t < 0
                      ? blue
                      : t < 0.32
                        ? "#4357ad"
                        : "#383666",
                );
              }
            }
            dot(x - 1, eave - 17, butter, 3, 2);
          }
          // Narrow elevated keep with daylight between the three rooflines.
          block(32, 55, 10, 34, stone, grey, slate);
          block(32, 25, 11, 4, stone, grey, slate);
          for (const k of [-10, -5, 0, 5, 10]) {
            block(32 + k, 21 - Math.abs(k) / 2, 2, 4, stone, grey, ivory);
          }
          banner(32, 1);
          slit(27, 26, 7);
          slit(37, 26, 7);
          band(32, 38, 9, grey, slate);
          wall(11, 55, 21, 16, 1, grey);
          wall(32, 65.5, 21, 16, -1, slate);
          tower(11, 55, 23);
          tower(53, 55, 23);
          block(32, 69, 15, 18, stone, grey, slate);
          block(32, 53, 16, 4, stone, grey, slate);
          for (const d of [-1, 1]) {
            for (const k of [0, 7, 14])
              block(32 + d * k, 49 - k / 2, 3, 4, stone, grey, ivory);
          }
          arch(24, 65);
          wall(36, 61, 7, 10, -1, flag);
          line([39, 51], [39, 58], ivory);
          line([37, 55], [41, 53], ivory);
          dot(29, 55, grey, 2);
          dot(33, 62, slate, 3);
          bush(9, 55);
          bush(44, 56);
          break;
        }
        case "Observatory": {
          const steel = "#8298c9",
            navy = "#384483",
            silver = "#d7e5f7";
          // Each vertical strip follows the same elliptical rim.
          const rimHeight = (dx: number) =>
            Math.round(11 * Math.sqrt(1 - (dx / 21) ** 2));
          for (let dx = -21; dx <= 21; dx++) {
            const base = 56 + rimHeight(dx);
            dot(32 + dx, 37, ink, 1, base - 36);
            if (Math.abs(dx) === 21) continue;
            dot(
              32 + dx,
              38,
              dx < -15 ? steel : dx < -2 ? silver : dx < 9 ? steel : navy,
              1,
              base - 38,
            );
            dot(32 + dx, base - 3, ink, 1, 3);
            dot(32 + dx, base - 2, dx < 0 ? steel : navy, 1, 2);
          }

          for (const x of [15, 32, 40, 48])
            stamp(
              x - 2,
              42,
              [
                ".000.",
                "01110",
                "02110",
                "02110",
                "01110",
                "01110",
                "00000",
                "33333",
              ],
              [ink, glass, sky, butter],
              (i) => rimHeight(x - 34 + i),
            );
          // Entrance follows the tangent of the left side of the drum.
          facade(
            18,
            51,
            [
              "...00000...",
              "..0111110..",
              ".011222110.",
              "01123332110",
              "01233333210",
              "01222222210",
              "01244444210",
              "01244244210",
              "01244244210",
              "01244244210",
              "01245244210",
              "01244244210",
              "01244244210",
              "00000000000",
            ],
            [ink, ivory, navy, sky, shade, butter],
          );
          line([18, 64], [28, 69], ink);
          line([18, 65], [28, 70], steel);
          // Shaded hemisphere and the rotating track.
          for (let dx = -23; dx <= 23; dx++) {
            const x = 32 + dx;
            const rim = 40 + Math.round(7 * Math.sqrt(1 - (dx / 23) ** 2));
            dot(x, rim - 1, ink, 1, 5);
            if (Math.abs(dx) === 22) dot(x, 39, ink, 1, 4);
            if (Math.abs(dx) < 23) dot(x, rim, dx < 0 ? silver : steel, 1, 3);
            if (Math.abs(dx) > 21) continue;
            const top = 37 - Math.round(Math.sqrt(441 - dx * dx));
            dot(x, top, ink, 1, rim - top + 1);
            for (let y = top + 1; y < rim - 1; y++) {
              // Quantize a spherical normal against one upper-left light.
              const nx = dx / 21,
                ny = (y - 37) / 21;
              const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
              const light = -0.46 * nx - 0.63 * ny + 0.62 * nz;
              const c =
                light > 0.96
                  ? "#ffffff"
                  : light > 0.78
                    ? ivory
                    : light > 0.54
                      ? silver
                      : light > 0.25
                        ? "#a6bde3"
                        : light > 0
                          ? steel
                          : navy;
              if ((ny < 0 && nx * nx + ny * ny > 0.94) || Math.abs(dx) === 21)
                continue;
              dot(x, y, c);
            }
          }
          // Close the steep part of the silhouette between adjacent columns.
          for (let dy = -20; dy <= 0; dy++) {
            const half = Math.round(Math.sqrt(441 - dy * dy));
            for (const sign of [-1, 1]) dot(32 + sign * half, 37 + dy, ink);
          }
          // The tube points up-right along a radius of the dome. Project
          // the opening, bearing, barrel and lens in this one coordinate frame.
          const mountX = 40,
            mountY = 29,
            length = 30;
          for (let y = 7; y <= 39; y++)
            for (let x = 30; x <= 62; x++) {
              const along = x - mountX - (y - mountY);
              const across = x - mountX + (y - mountY);
              const width = Math.abs(across);
              const bearing = (across / 11.5) ** 2 + (along / 7.5) ** 2;
              if (bearing <= 1) {
                const rim = across < -3 ? silver : across < 3 ? steel : navy;
                dot(x, y, bearing > 0.76 || bearing < 0.29 ? ink : rim);
              }
              if (along >= 0 && along <= length && width <= 6) {
                const metal =
                  across < -3
                    ? ivory
                    : across < 0
                      ? butter
                      : across < 4
                        ? tan
                        : wine;
                dot(
                  x,
                  y,
                  width === 6 || along % 16 < 2
                    ? ink
                    : along % 16 < 4
                      ? shade
                      : metal,
                );
              }
              const radiusSquared =
                (across / 8.8) ** 2 + ((along - length) / 5.3) ** 2;
              if (radiusSquared <= 1)
                dot(
                  x,
                  y,
                  radiusSquared > 0.58
                    ? ink
                    : radiusSquared > 0.32
                      ? butter
                      : across < 0
                        ? blue
                        : navy,
                );
            }
          dot(mountX + length / 2 - 1, mountY - length / 2 - 1, ivory);
          bush(10, 55);
          bush(40, 60);
          banner(7, 43);
          break;
        }
        case "Pagoda":
          for (let i = 0; i < 3; i++) {
            const r = 18 - i * 4,
              y = 68 - i * 16;
            block(32, y, r, 13, coral, wine, butter);
            for (let dx = 2; dx < r - 2; dx += 4) {
              wall(32 + dx, y - 3 - dx / 2, 3, 7, -1, glass);
              wall(29 - dx, y - 4 - dx / 2, 3, 7, 1, butter);
            }
            band(32, y - 1, r, ink, ink);
            cap(32, y - 11, r + 5, 0, pine);
            band(32, y - 12, r + 4, butter, tan);
            for (const side of [-1, 1]) {
              const tip = 32 + side * (r + 5);
              line(
                [32, y - 12],
                [tip, y - 15 - r / 2],
                side === 1 ? leaf : "#78d784",
              );
            }
            for (const sign of [-1, 1]) {
              const x = 32 + sign * (r + 5),
                top = y - 14 - r / 2;
              poly(pine, [
                [x - sign * 6, top],
                [x, top - 3],
                [x, top + 2],
              ]);
              dot(x - 1, top - 4, butter, 2, 2);
            }
            if (i === 0) {
              arch(24, 65);
              bush(44, 58);
              bush(9, 55);
            }
          }
          banner(32, 0);
          break;
        case "Windmill": {
          roundSection(58, 17, 54, 17, tan, wine, shade);
          roundSection(54, 16, 29, 11, ivory, "#efbe83", tan);
          roundSection(30, 14, 17, 1, coral, "#df4846", wine);
          door(22, 60);
          pane(36, 58, -1);
          slit(38, 38);
          bush(40, 57);
          banner(49, 43);
          // Paint all four wooden spars over the tower, then their canvas.
          for (const [a, b] of [
            [1, 2],
            [2, -1],
            [-1, -2],
            [-2, 1],
          ]) {
            const at = (r: number, t: number): Point => {
              const horizontal = a * r - b * t,
                vertical = b * r + a * t;
              const u = Math.round(0.78 * horizontal + 0.28 * vertical);
              return [
                24 + u,
                33 +
                  Math.floor(u / 2) +
                  Math.round(0.84 * vertical - 0.3 * horizontal),
              ];
            };
            poly(ivory, [at(3, 0), at(10, 0), at(10, 2), at(3, 2)]);
            for (const i of [5, 7, 9]) line(at(i, 0), at(i, 1.5), tan);
            line(at(0, 0), at(10, 0), ink);
            line(at(0, -0.5), at(10, -0.5), shade);
          }
          stamp(
            21,
            30,
            [
              "..000..",
              ".01110.",
              "0111110",
              "0112110",
              "0111110",
              ".01110.",
              "..000..",
            ],
            [ink, wine, butter],
          );
          break;
        }
        case "Office tower": {
          // Set the glass shaft back six pixels on each face of the lobby.
          const podium = 68,
            lobbyHeight = 12,
            ledge = podium - lobbyHeight;
          const base = ledge - 3,
            top = 21;
          block(32, podium, 22, lobbyHeight, ivory, "#486391", silverBlue);
          band(32, ledge + 2, 22, blue, slate);
          block(32, base, 16, base - top, "#88dce7", "#366098", ivory);
          for (let y = base - 2; y >= top + 4; y -= 6) ribbon(32, y, 16, 4);
          for (const side of [-1, 1])
            for (const d of [1, 8, 15]) {
              dot(
                32 + d * side,
                top - d / 2,
                side < 0 ? ivory : "#638ebe",
                1,
                base - top,
              );
            }
          block(32, top, 17, 2, ivory, blue, silverBlue);
          block(32, 16, 7, 3, blue, shade, ivory);
          const entry = 16,
            threshold = podium - (32 - entry) / 2;
          wall(entry, threshold, 10, 9, 1, glass);
          facade(
            entry + 1,
            threshold - 8,
            [
              "111101111",
              "122101221",
              "122101221",
              "111101111",
              "111101111",
              "111101111",
              "111101111",
              "111101111",
            ],
            [ink, glass, sky],
          );
          wall(entry - 2, threshold - 10, 14, 2, 1, blue);
          wall(35, podium - 3.5, 16, 6, -1, glass);
          for (const x of [37, 41, 45, 49])
            dot(x, podium - 7 - (x - 32) / 2, sky, 1, 4);
          bush(36, 61);
          bush(44, 57);
          banner(37, 1);
          break;
        }
        case "Bank":
          block(32, 68, 22, 22, ivory, "#8a8ca5", tan);
          for (const y of [67, 69]) band(32, y, 23, tan, shade);
          for (const x of [36, 43, 50]) slit(x, 48 - (x - 32) / 2, 11);
          arch(21, 60);
          for (const x of [11, 27]) {
            const y = 56 + (x - 11) / 2;
            wall(x, y, 4, 18, 1, butter);
            wall(x - 1, y + 1, 6, 3, 1, ivory);
            wall(x - 1, y - 15, 6, 3, 1, ivory);
          }
          block(32, 48, 24, 4, ivory, tan, "#6aa895");
          block(32, 42, 18, 4, leaf, pine, "#9cdeaf");
          block(32, 36, 12, 3, ivory, shade, pine);
          block(32, 30, 6, 3, ivory, tan, shade);
          facade(
            25,
            11,
            [
              "....000000....",
              "..0011111100..",
              ".011222222110.",
              "01122200222110",
              "01220000002210",
              "01200200222210",
              "01200200222210",
              "01220000002210",
              "01222200200210",
              "01222200200210",
              "01220000002210",
              "01122200222110",
              ".011222222110.",
              "..0011111100..",
              "....000000....",
            ],
            [ink, orange, butter],
          );
          band(32, 46, 23, butter, shade);
          bush(11, 55);
          bush(40, 59);
          banner(45, 18);
          break;
        case "Hotel":
          block(32, 69, 20, 40, "#ffbc8c", wine, ivory);
          for (const y of [38, 48]) floor(y);
          block(32, 30, 22, 4, ivory, wine, coral);
          block(32, 23, 13, 5, coral, wine, ivory);
          for (const x of [35, 44]) pane(x, 62 - (x - 35) / 2, -1);
          poly(coral, [
            [12, 62],
            [19, 58.5],
            [28, 63],
            [21, 66.5],
          ]);
          wall(18, 62, 10, 12, 1, glass);
          dot(23, 55, ink, 1, 9);
          for (const x of [11, 26]) dot(x, 47 + (x - 11) / 2, ink, 1, 13);
          poly(wine, [
            [14, 44],
            [30, 52],
            [26, 56],
            [10, 48],
          ]);
          wall(10, 51, 16, 3, 1, coral);
          line([11, 49], [25, 56], butter);
          wall(46, 46, 10, 22, -1, wine);
          wall(47, 44, 8, 18, -1, coral);
          facade(
            48,
            28,
            [
              "11...11",
              "11...11",
              "11...11",
              "11...11",
              "1111111",
              "1111111",
              "11...11",
              "11...11",
              "11...11",
              "11...11",
            ],
            [ink, night ? sky : ivory],
            -1,
          );
          for (const x of [49, 52, 54]) dot(x, 41 - (x - 48) / 2, butter, 1, 2);
          bush(36, 61);
          banner(32, 1);
          break;
        case "Studio":
          block(32, 68, 22, 20, "#e28764", wine, ivory);
          ribbon(32, 61, 22, 10);
          door(23, 63);
          block(32, 49, 24, 3, ivory, tan, "#687e9c");
          // Both panels are inset on the flat roof in diamond coordinates.
          for (const x of [16, 25]) {
            const y = 34 + (x - 16) / 2;
            poly(slate, [
              [x, y],
              [x + 13, y - 6.5],
              [x + 20, y - 3],
              [x + 7, y + 3.5],
            ]);
            for (const j of [4, 8])
              line([x + j, y - j / 2], [x + j + 7, y - j / 2 + 3.5], blue);
            line([x + 3, y + 1.5], [x + 16, y - 5], silverBlue);
          }
          // An artist's easel outside.
          line([10, 60], [17, 41], ink);
          line([23, 66], [17, 41], ink);
          wall(11, 56, 12, 12, 1, ivory);
          facade(
            12,
            46,
            [
              "1111111111",
              "1111111221",
              "1111111221",
              "1133111111",
              "1333311441",
              "3333334444",
              "3333344444",
              "4444444444",
            ],
            [ink, blue, butter, pine, leaf],
          );
          bush(43, 56);
          banner(43, 15);
          break;
        case "Coworking":
          block(32, 68, 22, 15, ivory, "#426a7e", grass);
          ribbon(32, 63, 22, 8);
          door(23, 63);
          block(32, 54, 24, 3, butter, tan, leaf);
          block(38, 47, 15, 14, butter, orange, ivory);
          ribbon(38, 44, 15, 8);
          block(38, 34, 17, 3, ivory, tan, grass);
          block(45, 27, 5, 3, ivory, shade, slate);
          for (const [x, y] of [
            [13, 36],
            [20, 39],
            [26, 42],
            [32, 20],
            [40, 22],
          ])
            bush(x, y);
          band(38, 32, 16, ivory, tan);
          bush(36, 61);
          banner(44, 10);
          break;
        case "Headquarters": {
          // All floors share one centre. With a 2:1 projection the front
          // corner retreats half a pixel vertically per pixel of setback.
          let base = 68,
            previous = 22;
          for (const [r, h] of [
            [22, 16],
            [16, 17],
            [10, 12],
          ]) {
            base -= (previous - r) / 2;
            block(32, base, r, h, "#46638a", "#31375a", silverBlue);
            for (const side of [-1, 1]) {
              for (let d = 3; d <= r - 4; d += 5) {
                const x = 32 + side * d,
                  y = base - d / 2;
                wall(x, y - 2, 3 * side, h - 5, -side, glass);
                dot(x + side, y - h + 3, sky, 1, h - 7);
                dot(x - side, y - h + 1, side < 0 ? butter : tan, 1, h - 2);
              }
            }
            base -= h;
            band(32, base + 1, r - 1, ivory, butter);
            previous = r;
          }
          wall(16, 60, 12, 11, 1, ink);
          facade(
            17,
            50,
            [
              "11110111111",
              "12210112221",
              "12210112221",
              "11110111111",
              "11110111111",
              "11110111111",
              "11110111111",
              "11110111111",
              "11110111111",
            ],
            [ink, glass, sky],
          );
          wall(14, 49, 16, 3, 1, butter);
          line([15, 48], [29, 55], ivory);
          bush(8, 55);
          bush(38, 61);
          bush(44, 58);
          banner(32, 0);
          break;
        }
        case "Factory":
          block(32, 69, 22, 18, "#db7752", wine, slate);
          for (const x of [28, 44]) {
            const y = x === 28 ? 11 : 15;
            block(x, 37, 4, 37 - y, coral, wine, ink);
            for (const level of [y + 5, y + 13])
              block(x, level, 4, 3, ivory, tan, ink);
            block(x, y + 1, 5, 3, ivory, tan, ink);
          }
          for (const x of [10, 21]) {
            const y = 40 + (x - 10) / 2;
            poly(butter, [
              [x, y],
              [x, y - 12],
              [x + 11, y + 5.5],
            ]);
            poly("#6389a8", [
              [x, y - 12],
              [x + 22, y - 23],
              [x + 33, y - 5.5],
              [x + 11, y + 5.5],
            ]);
            for (let j = 1; j <= 3; j++)
              line(
                [x + 3 * j, y - 12 + 5 * j],
                [x + 22 + 3 * j, y - 23 + 5 * j],
                slate,
              );
            wall(x + 1, y - 1, 4, 5, 1, glass);
            dot(x + 2, y - 4, sky, 2, 2);
          }
          loadingBay(13, 59, 10);
          door(25, 65);
          for (const x of [35, 44]) pane(x, 62 - (x - 35) / 2, -1);
          banner(8, 44);
          break;
        case "Workshop": {
          block(28, 66, 19, 20, orange, "#ac4e42", slate);
          block(28, 46, 21, 4, blue, slate, silverBlue);

          poly("#74829e", [
            [12, 31.5],
            [28, 23.5],
            [44, 31.5],
            [28, 39.5],
          ]);
          block(30, 33, 6, 4, ivory, slate, blue);
          for (let i = 0; i < 3; i++)
            line([26 + 2 * i, 29 + i], [31 + 2 * i, 26.5 + i], ink);
          loadingBay(11, 57, 14);
          wall(31, 53, 13, 6, -1, glass);
          for (let x = 33; x < 44; x += 4) dot(x, 47 - (x - 31) / 2, sky, 2, 4);
          // A stack of horizontal tyres on the forecourt.
          oval(41, 61, 10, 5, leaf, leaf);
          for (const y of [61, 57, 53]) {
            oval(41, y, 7, 3, ink);
            oval(41, y - 1, 7, 3, slate);
            oval(41, y - 3, 7, 3, "#514967");
            oval(41, y - 3, 3, 1, ink);
            dot(35, y - 1, silverBlue, 2);
          }
          banner(40, 15);
          break;
        }
        case "Warehouse": {
          block(28, 66, 20, 22, "#a6b3c9", "#506282", silverBlue);
          block(28, 45, 21, 4, blue, slate, "#7f96ac");
          for (let i = 0; i < 5; i++) {
            const x = 13 + 3 * i,
              y = 31 + 1.5 * i;
            line([x, y], [x + 15, y - 7.5], ivory);
          }
          loadingBay(9, 56, 8);
          loadingBay(18, 60.5, 8);
          wall(31, 51, 14, 5, -1, glass);
          for (const x of [34, 38, 42]) dot(x, 46 - (x - 31) / 2, ink, 1, 5);
          // The dock extends eight pixels out from the warehouse wall.
          wall(28, 66, 8, 2, 1, slate);
          wall(36, 70, 20, 2, -1, shade);
          poly("#b9b1aa", [
            [28, 64],
            [48, 54],
            [56, 58],
            [36, 68],
          ]);
          for (const x of [48, 42, 36]) {
            const y = 68 - (x - 36) / 2;
            crate(x, y);
            if (x === 48) crate(x, y - 6);
          }
          banner(38, 15);
          break;
        }
        case "Sawmill":
          block(28, 65, 18, 17, tan, shade, ivory);
          // Timber shed with a low corrugated roof.
          poly(wine, [
            [8, 38],
            [18, 23],
            [38, 13],
            [28, 28],
          ]);
          poly(butter, [
            [9, 38],
            [18, 24],
            [29, 48],
          ]);
          poly("#cd7042", [
            [18, 23],
            [38, 13],
            [50, 37],
            [30, 47],
          ]);
          for (let i = 0; i < 5; i++)
            line([20 + 2 * i, 26 + 4 * i], [39 + 2 * i, 16.5 + 4 * i], wine);
          wall(30, 49, 20, 2, -1, shade);
          wall(13, 57, 12, 12, 1, ink);
          slit(18, 32, 5);
          // The stack rests on two wooden sleepers. Each log is a swept
          // disc with a closed back end and one visible cut face.
          for (const k of [3, 12]) wall(27 + k, 62 - k / 2, 15, 2, 1, shade);
          for (const [x, y] of [
            [29, 58],
            [38, 62],
            [33, 54],
          ]) {
            // Project the cut face with horizontal axis (1, 1/2) and
            // vertical axis (0, sqrt(3/2)). Sweep it along (1, -1/2).
            for (let dx = -4; dx <= 18; dx++) {
              for (let dy = -12; dy <= 5; dy++) {
                const z = dy - dx / 2;
                const t = Math.max(0, Math.min(14, (1.5 * dx - z) / 2.5));
                const radius2 = (dx - t) ** 2 + (z + t) ** 2 / 1.5;
                if (radius2 > 14) continue;
                const face = dx * dx + (z * z) / 1.5;
                const height = dy + dx / 2;
                let c =
                  height < -2
                    ? butter
                    : height < 0
                      ? tan
                      : height < 2
                        ? "#a4563a"
                        : shade;
                if (radius2 > 8) c = ink;
                if (face <= 14)
                  c =
                    face > 8
                      ? ink
                      : face > 3
                        ? butter
                        : face > 0.5
                          ? tan
                          : ivory;
                dot(x + dx, y + dy, c);
              }
            }
          }
          banner(8, 43);
          break;
        case "Power plant": {
          // Front edges of the foundation and shell follow concentric ellipses.
          oval(32, 57, 21, 10, slate);
          oval(32, 55, 21, 10, silverBlue);
          oval(32, 55, 19, 9, ink);
          for (let dx = -18; dx <= 18; dx += 4) {
            const y = 55 + Math.round(9 * Math.sqrt(1 - (dx / 19) ** 2));
            for (const side of [-1, 1])
              line(
                [32 + dx, y],
                [32 + dx + 2 * side, y - 7],
                dx < 0 ? ivory : silverBlue,
              );
          }
          // Sample the flared outline by screen row to keep it watertight.
          for (let y = 16; y <= 58; y++) {
            const r = Math.round(10 + ((Math.min(y, 50) - 29) / 7) ** 2);
            for (let dx = -r; dx <= r; dx++) {
              const edge = 50 + Math.round(8 * Math.sqrt(1 - (dx / 19) ** 2));
              if (y > edge || Math.abs(dx) > 19) continue;
              const t = dx / r;
              const stripe = y - Math.round(5 * Math.sqrt(1 - t * t));
              const c =
                t < -0.8
                  ? silverBlue
                  : t < -0.28
                    ? ivory
                    : t < 0.14
                      ? silverBlue
                      : t < 0.66
                        ? "#95aec9"
                        : slate;
              dot(
                32 + dx,
                y,
                Math.abs(dx) === r || y === edge
                  ? ink
                  : y > edge - 3
                    ? slate
                    : stripe < 24
                      ? t < -0.25
                        ? coral
                        : t < 0.4
                          ? "#cd454b"
                          : wine
                      : stripe === 24
                        ? ink
                        : c,
              );
            }
          }
          oval(32, 16, 15, 7, ivory);
          oval(32, 16, 12, 5, slate);
          oval(32, 17, 10, 3, ink, ink);
          bush(9, 55);
          bush(43, 57);
          bush(49, 54);
          banner(10, 42);
          break;
        }
        case "Silos": {
          // Separate grain bins share a high conveyor and a service ladder.
          function bin(x: number, y: number, h: number) {
            const top = y - h;
            for (let dx = -11; dx <= 11; dx++) {
              const arc = Math.round(Math.sqrt(121 - dx * dx) / 2);
              const shadeColor =
                dx < -7
                  ? silverBlue
                  : dx < -2
                    ? ivory
                    : dx < 4
                      ? silverBlue
                      : dx < 9
                        ? "#8192ae"
                        : slate;
              dot(x + dx, top, ink, 1, h + arc + 1);
              if (Math.abs(dx) < 11)
                dot(x + dx, top + 1, shadeColor, 1, h + arc - 1);
              for (const band of [4, 12, h - 5])
                dot(x + dx, top + arc + band, slate);
              const peak = top - 10 + Math.floor((Math.abs(dx) * 10) / 11);
              dot(x + dx, peak, ink, 1, top + arc - peak + 1);
              if (Math.abs(dx) < 11)
                dot(
                  x + dx,
                  peak + 1,
                  dx < -3 ? butter : dx < 3 ? coral : wine,
                  1,
                  top + arc - peak - 1,
                );
            }
            oval(x, top - 10, 3, 1, slate);
          }
          oval(32, 57, 23, 9, leaf, leaf);
          bin(44, 53, 28);
          bin(20, 56, 32);
          wall(30, 32, 5, 3, 1, slate);
          for (const x of [18, 23]) dot(x, 31, ink, 1, 29);
          for (let y = 33; y < 59; y += 4) line([18, y], [23, y], tan);
          block(32, 66, 7, 8, tan, shade, ivory);
          door(26, 63);
          bush(12, 55);
          bush(39, 56);
          banner(44, 2);
          break;
        }
        case "Pines":
          fir(31, 52);
          fir(43, 59);
          fir(22, 64);
          bush(32, 61);
          bush(39, 58);
          // A mushroom in the clearing.
          dot(32, 55, ivory, 2, 3);
          dot(30, 54, coral, 5, 2);
          break;
        case "Blossom":
          oval(34, 59, 15, 6, leaf, leaf);
          oval(33, 61, 7, 3, pine, pine);
          block(32, 64, 4, 20, shade, ink, tan);
          for (const x of [17, 43]) {
            line([32, 56], [x, 40], ink);
            line([31, 54], [x, 38], shade);
            line([31, 53], [x, 37], tan);
          }
          line([30, 61], [30, 47], tan);
          // Overlapping lobes share an outline, with lighter petals on top.
          for (const pass of [0, 1])
            for (const [x, y, r] of [
              [17, 40, 9],
              [23, 34, 9],
              [34, 31, 10],
              [42, 36, 8],
              [47, 42, 7],
              [31, 41, 10],
              [22, 46, 6],
              [39, 45, 6],
            ]) {
              if (!pass) {
                oval(x, y, r + 1, r - 1, ink);
                continue;
              }
              oval(x, y, r, r - 2, wine, wine);
              oval(x - 1, y - 1, r - 1, r - 3, "#e65086", "#e65086");
              oval(x - 1, y - 2, r - 2, r - 4, pink, pink);
              dot(x - 5, y - 4, "#ffd2ce", 4, 2);
              dot(x - 3, y - 5, ivory, 2);
              dot(x + 2, y - 2, "#ffd2ce", 2);
              dot(x + 3, y + 2, pink, 2);
              dot(x - 1, y + 3, pink);
            }
          for (let i = 0; i < 12; i++)
            dot(15 + i * 3, 57 + ((i * 7) % 8), pink, 2);
          break;
        case "Farm":
          field();
          block(19, 55, 6, 6, butter, tan, butter);
          line([17, 46], [22, 49], shade);
          dot(17, 48, shade, 1, 6);
          for (let i = 0; i < 4; i++) {
            dot(31 + 6 * i, 38 + 3 * i, shade, 2, 9);
            dot(31 + 6 * i, 38 + 3 * i, ivory, 2);
          }
          line([30, 40], [51, 50], tan);
          line([30, 43], [51, 53], shade);
          // Scarecrow in the wheat
          stamp(
            27,
            34,
            [
              "....00000....",
              "....01110....",
              "..000000000..",
              "....02220....",
              "....03030....",
              ".....000.....",
              "0000044400000",
              "..444424444..",
              "....04440....",
              "....04440....",
              "....00000....",
              "......3......",
              "......3......",
              "......3......",
            ],
            [ink, tan, butter, shade, coral],
          );
          break;
        case "Pond":
          oval(32, 58, 21, 10, pine);
          oval(32, 59, 19, 8, "#239cc4", pine);
          oval(32, 60, 18, 7, water, water);
          line([20, 58], [30, 53], "#a7f9ff");
          for (const [x, y] of [
            [28, 61],
            [39, 56],
            [34, 52],
          ]) {
            dot(x, y, pine, 6, 2);
            dot(x + 1, y - 1, pink, 3);
          }
          for (const [x, y] of [
            [18, 56],
            [40, 52],
            [42, 54],
          ]) {
            dot(x, y - 7, pine, 1, 8);
            dot(x, y - 9, tan, 1, 4);
          }
          stamp(
            22,
            52,
            ["..000....", ".0210....", "..010.00.", "..011110.", "...0000.."],
            [ink, ivory, orange],
          );
          dot(21, 54, orange, 2);
          dot(24, 58, ivory, 5);
          bush(12, 51);
          bush(35, 62);
          break;
        case "Canal":
        case "Bridge":
          poly(
            water,
            [
              [0, 58],
              [32, 42],
              [63, 58],
              [32, 74],
            ],
            water,
          );
          for (let i = 0; i < 9; i++) {
            const x = 11 + ((i * 13) % 40),
              y = 53 + ((i * 7) % 11);
            dot(x, y, "#2497c8", 5);
            dot(x + 2, y - 1, night ? "#8ac7d5" : "#a6f6f4", 3);
          }
          if (kind === "Bridge") {
            wall(8, 57, 32, 4, 1, shade);
            wall(40, 73, 16, 4, -1, wine);
            poly(tan, [
              [8, 53],
              [24, 45],
              [56, 61],
              [40, 69],
            ]);
            for (let x = 8; x < 40; x += 4) {
              line([x, 53 + (x - 8) / 2], [x + 16, 45 + (x - 8) / 2], shade);
              line(
                [x + 2, 53 + (x - 8) / 2],
                [x + 16, 46 + (x - 8) / 2],
                butter,
              );
            }
            for (const side of [0, 16]) {
              for (let i = 0; i < 5; i++) {
                const x = 8 + i * 8 + side,
                  y = 53 + i * 4 - side / 2;
                dot(x, y - 8, ink, 3, 11);
                dot(x + 1, y - 7, tan, 1, 8);
                dot(x, y - 9, butter, 3);
              }
              line([8 + side, 47 - side / 2], [40 + side, 63 - side / 2], ink);
              line([8 + side, 48 - side / 2], [40 + side, 64 - side / 2], wine);
            }
          } else {
            line([27, 50], [33, 47], ivory);
            dot(33, 47, ivory, 4);
            line([36, 66], [43, 63], ivory);
            dot(19, 60, "#2497c8", 6);
            dot(22, 59, ivory, 4);
          }
          break;
        case "Bus stop":
          roof(58, 28, "#c6b8a6");
          block(32, 61, 16, 16, "#94d4e4", "#447399", blue);
          block(32, 46, 18, 3, blue, "#37519a", ivory);
          for (const x of [18, 24, 30]) {
            const y = 36 + (x - 18) / 2;
            line([x, y], [x + 12, y - 6], "#417398");
            dot(x, y + 4, ink, 1, 12);
            dot(x + 1, y + 5, ivory, 1, 4);
          }
          wall(34, 58, 9, 11, -1, ivory);
          facade(
            36,
            48,
            ["11111", "11111", ".....", "00000", ".....", "0000."],
            ["#417398", coral],
            -1,
          );
          // Front and rear rails run parallel to the glass. The seat
          // projects four pixels toward the pavement, rising two at the back.
          poly(
            "#998186",
            [
              [13, 59],
              [27, 66],
              [32, 63.5],
              [18, 56.5],
            ],
            "#998186",
          );
          for (const x of [15, 25]) {
            const y = 56 + (x - 15) / 2;
            dot(x, y - 2, ink, 2, 6);
            dot(x + 4, y - 10, ink, 1, 12);
          }
          wall(17, 49, 14, 4, 1, tan);
          line([18, 47], [30, 53], butter);
          wall(13, 55, 14, 2, 1, shade);
          wall(27, 62, 4, 2, -1, shade);
          poly(butter, [
            [13, 53],
            [27, 60],
            [31, 58],
            [17, 51],
          ]);
          line([16, 53], [28, 59], tan);
          bush(5, 54);
          dot(52, 38, ink, 2, 22);
          facade(
            48,
            37,
            [
              "0000000000",
              "0111111110",
              "0122222210",
              "0123333210",
              "0123333210",
              "0122222210",
              "0101111010",
              "0111111110",
              "0000000000",
            ],
            [ink, blue, ivory, "#417398"],
            -1,
          );
          break;
        case "Market":
          block(32, 67, 18, 6, tan, shade, butter);
          for (const x of [16, 32, 48]) {
            const y = 42 - Math.abs(x - 32) / 2;
            dot(x - 1, y, ink, 3, 20);
            dot(x, y, tan, 1, 19);
          }
          for (const [x, y, c] of [
            [20, 54, coral],
            [28, 58, orange],
            [36, 58, leaf],
            [44, 54, butter],
          ] as const) {
            block(x, y, 5, 3, tan, shade, pine);
            for (const dx of [-3, 0, 3]) {
              dot(x + dx - 1, y - 7, c, 3, 3);
              dot(x + dx - 1, y - 7, ivory);
            }
          }
          band(32, 64, 17, shade, wine);
          for (const side of [-1, 1]) {
            for (let i = 0; i < 5; i++) {
              const x = 32 + side * i * 4,
                y = 42 - i * 2;
              const stripe =
                i % 2 ? (side < 0 ? ivory : butter) : side < 0 ? coral : wine;
              poly(
                stripe,
                [
                  [32, 22],
                  [x, y],
                  [x + side * 4, y - 2],
                ],
                stripe,
              );
            }
            for (let dx = 0; dx <= 20; dx++) {
              const y = 42 - Math.ceil(dx / 2);
              const pale = Math.floor(dx / 4) % 2;
              dot(32 + side * dx, y, ink, 1, 4);
              if (dx > 0 && dx < 20)
                dot(
                  32 + side * dx,
                  y + 1,
                  pale ? butter : side < 0 ? wine : shade,
                  1,
                  2,
                );
            }
            line([32, 22], [32 + 20 * side, 32], ink);
          }
          line([32, 22], [32, 45], ink);
          bush(8, 56);
          banner(32, 10);
          break;
        case "Playground":
          roof(58, 25, butter);
          for (const x of [16, 36]) {
            const y = 32 + (x - 16) / 2;
            for (const dir of [-1, 1]) {
              line([x, y], [x + dir * 6, y + 19 - dir * 3], ink);
              line([x + 1, y], [x + dir * 6 + 1, y + 19 - dir * 3], blue);
            }
          }
          wall(14, 33, 24, 3, 1, coral);
          for (const x of [21, 29]) dot(x, 36 + (x - 21) / 2, ink, 1, 15);
          wall(20, 51, 10, 2, 1, blue);
          // The ladder sits behind the slide, with its feet on the sand.
          for (let i = 0; i < 4; i++)
            line([43, 44 + 4 * i], [49, 47 + 4 * i], ink);
          for (const x of [43, 49]) dot(x, 40 + (x - 43) / 2, blue, 2, 16);
          poly(coral, [
            [28, 64],
            [43, 42],
            [50, 45.5],
            [35, 67.5],
          ]);
          line([30, 63], [44, 43], butter);
          line([33, 65], [47, 45], orange);
          wall(28, 65, 7, 2, 1, wine);
          bush(10, 56);
          bush(43, 56);
          break;
        default: {
          const unknown: never = kind;
          throw Error(unknown);
        }
      }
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
