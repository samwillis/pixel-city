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
    if (kind === "Park" || kind === "Tree") {
      function tree(x: number, y: number) {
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
        tree(22, 54);
        tree(36, 50);
        roof(59, 14, ivory);
        roof(59, 10, "#4cbbea");
        dot(31, 49, sky, 2, 11);
        dot(30, 48, ivory, 4, 2);
        dot(29, 55, ivory, 6);
        for (const s of [-1, 1]) {
          for (let j = 0; j < 8; j++)
            dot(32 + s * j, Math.floor(48 - j + (j * j) / 4), sky);
          dot(32 + 6 * s, 58, ivory, 2);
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
      facade(
        24,
        25,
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
        dot(18, y - 2, leaf, 4, 2);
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
        dot(x + 4, y - 2, butter);
      }
      function fir(x: number, y: number, hue = leaf) {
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
        for (let i = 0; i < 6; i++) {
          const x = 10 + i * 4,
            y = 58 + i * 2;
          line([x, y], [x + 22, y - 11], shade);
          for (let j = 0; j < 6; j++) {
            dot(x + 4 * j, y - 2 * j - 2, i % 2 ? butter : leaf, 3, 2);
            dot(x + 4 * j, y - 2 * j - 3, grass);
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
        if (kind === "Diner" || kind === "Bookshop") {
          wall(8, 45, 24, 4, 1, c);
          line([9, 43], [31, 54], ivory);
        } else {
          for (let i = 0; i < 6; i++) {
            const x = 10 + 4 * i,
              y = 41 + 2 * i;
            const stripe = i % 2 ? ivory : c;
            poly(
              stripe,
              [
                [x, y],
                [x + 4, y + 2],
                [x - 1, y + 8],
                [x - 5, y + 6],
              ],
              stripe,
            );
            wall(x - 5, y + 9, 4, 3, 1, i % 2 ? butter : dark);
          }
          line([5, 47], [29, 59], ink);
        }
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
            block(44, 65, 6, 4, butter, orange, ivory);
          } else {
            for (let y = 49; y < 60; y += 3) line([13, y], [31, y + 9], shade);
            pane(14, 55, 1);
            door();
            pane(38, 60, -1);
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
          block(43, 30, 4, 6, coral, wine, ink);
          block(27, 29, 7, 3, ivory, shade, glass);
          band(32, 41, 19, butter, shade);
          wall(14, 50, 16, 2, 1, ivory);
          for (const x of [14, 18, 22, 26, 30])
            dot(x, 46 + (x - 14) / 2, ink, 1, 4);
          line([14, 46], [30, 54], ink);
          bush(37, 61);
          door();
          bush(12, 55);
          banner(38, 9);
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
          line([34, 67], [42, 63], ivory);
          dot(52, 40, shade, 2, 17);
          stamp(
            45,
            33,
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
          banner(9, 37);
          break;
        case "Bakery":
          shop(orange, wine);
          block(40, 37, 4, 10, tan, wine, ivory);
          block(40, 27, 5, 2, ivory, shade, ink);
          block(27, 42, 6, 2, tan, shade, butter);
          for (const x of [24, 31]) dot(x, 31 + (x - 24) / 2, ink, 1, 6);
          facade(
            20,
            27,
            [
              "...0000000000...",
              ".00112112112100.",
              "0111121121121110",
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
          block(30, 42, 10, 3, leaf, pine, grass);
          dot(28, 30, ink, 3, 6);
          facade(
            24,
            23,
            [
              "....0.22..",
              "....022...",
              ".00000000.",
              "0111311110",
              "0131111110",
              "0111111110",
              ".01111110.",
              "..000000..",
            ],
            [ink, coral, grass, ivory],
          );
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
          line([16, 38], [24, 26], ivory);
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
          banner(34, 7);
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
          bush(8, 56);
          break;
        case "Diner":
          shop(coral, wine);
          for (const x of [24, 36]) dot(x, 28 + (x - 24) / 2, ink, 2, 8);
          line([21, 34], [39, 43], shade);
          facade(
            19,
            16,
            [
              ".......00000000.......",
              ".....001111111100.....",
              "...0011211112111100...",
              "..011111111111211110..",
              ".01112111121111111110.",
              ".00000000000000000000.",
              "0333303333333033333330",
              ".04444444444444444440.",
              ".05555555222555555550.",
              ".05555555525555555550.",
              "..000000000000000000..",
              "..011111111111111110..",
              "...0000000000000000...",
            ],
            [ink, orange, ivory, leaf, coral, shade],
          );
          for (let i = 0; i < 7; i++)
            dot(9 + i * 3, 43 + Math.floor(i * 1.5), night ? sky : butter, 2);
          for (let i = 0; i < 5; i++)
            wall(33 + i * 4, 68 - i * 2, 4, 3, -1, i % 2 ? ivory : ink);
          lamp(11, 50);
          break;
        case "Clinic":
          block(32, 69, 20, 27, ivory, "#91b1cf", ivory);
          pane(14, 55, 1);
          pane(35, 62, -1);
          pane(44, 57, -1);
          floor(51);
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
          pane(14, 54, 1);
          pane(35, 61, -1);
          pane(45, 56, -1);
          band(32, 50, 21, ivory, wine);
          cap(32, 48, 24, 0, blue);
          block(32, 35, 10, 13, butter, tan, ivory);
          cap(32, 22, 12, 2, blue);
          clock(27, 26);
          slit(36, 23);
          arch(25, 65);
          lamp(10, 47);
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
          for (let i = 0; i < 5; i++)
            line([17 + i * 2, 42 - i], [24 + i * 2, 46 - i], tan);

          pane(34, 37, 1);
          pane(35, 60, -1);
          pane(44, 56, -1);
          block(41, 22, 4, 4, butter, coral, coral);
          banner(12, 26);
          break;
        case "Station":
          block(32, 66, 24, 14, ivory, "#527498", blue);

          for (const x of [12, 22]) wall(x, 55 + (x - 12) / 2, 8, 10, 1, glass);
          block(32, 52, 26, 3, blue, "#34577f", "#a4d4e2");
          for (let i = 0; i < 5; i++) {
            const x = 13 + i * 4,
              y = 39 + i * 2;
            line([x, y], [x + 21, y - 11], blue);
            line([x, y - 1], [x + 20, y - 11], ivory);
          }
          band(32, 49, 24, ivory, blue);
          for (const x of [13, 23]) {
            const y = 52 + (x - 13) / 2;
            wall(x, y, 6, 6, 1, coral);
            facade(x + 1, y - 5, ["1111", "1111", "1111"], [ink, sky]);
            dot(x + 1, y, butter);
            dot(x + 5, y + 2, butter);
          }
          block(25, 44, 11, 13, ivory, tan, blue);
          cap(25, 31, 13, 2, blue);
          clock(19, 34);
          pane(27, 40, -1);
          lamp(49, 47);
          pane(36, 59, -1);
          pane(45, 55, -1);
          line([11, 60], [33, 71], ink);
          line([13, 59], [35, 70], ink);
          banner(44, 18);
          break;
        case "Library": {
          block(32, 69, 20, 24, "#bd6254", wine, ivory);
          pitched(45, wine, shade, tan);
          clock(22, 33);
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
          lamp(42, 52);
          banner(9, 45);

          break;
        }

        case "Museum": {
          block(32, 69, 22, 20, shade, "#6c647d", ivory);
          for (const y of [66, 68, 70]) band(32, y, 24, ivory, tan);
          for (const i of [0, 3]) {
            wall(11 + i * 6, 55 + i * 3, 3, 15, 1, ivory);
            wall(34 + i * 6, 65 - i * 3, 3, 15, -1, butter);
            dot(10 + i * 6, 40 + i * 3, ivory, 5, 2);
            dot(33 + i * 6, 50 - i * 3, tan, 5, 2);
          }
          for (const x of [40, 46])
            wall(x, 65 - (x - 34) / 2, 3, 15, -1, butter);
          arch(21, 60);
          block(32, 51, 24, 4, ivory, tan, ivory);
          cap(32, 47, 24, 0, blue);
          band(32, 45, 22, sky, glass);
          poly(ivory, [
            [7, 36],
            [19, 29],
            [33, 49],
          ]);
          facade(
            16,
            34,
            [".000.", "01110", "01210", "01110", ".000."],
            [ink, butter, tan],
          );
          for (let i = 0; i < 3; i++)
            line([11 - i, 60 + i], [25 - i, 67 + i], shade);
          bush(35, 62);
          bush(46, 56);
          banner(45, 19);
          break;
        }
        case "Lighthouse": {
          block(32, 65, 15, 6, "#aaa1af", shade, ivory);
          for (let i = 0; i < 4; i++)
            block(
              32,
              60 - 8 * i,
              12 - i,
              9,
              i % 2 ? ivory : coral,
              i % 2 ? "#dbab97" : wine,
              ivory,
            );
          for (const [x, y] of [
            [36, 46],
            [28, 37],
            [36, 30],
          ])
            slit(x, y, 4);
          block(32, 30, 14, 3, ink, shade, ivory);
          block(32, 26, 9, 10, butter, orange, ivory);
          for (let i = -1; i <= 1; i++) dot(31 + i * 5, 15, ink, 1, 8);
          dot(26, 16, sky, 4, 6);
          dot(33, 16, sky, 3, 6);
          for (let i = -3; i <= 3; i++)
            dot(32 + 4 * i, 23 - 2 * Math.abs(i), ink, 1, 5);
          band(32, 23, 14, ink, ink);
          cap(32, 17, 12, 1, coral);
          dot(32, 0, ink, 1, 5);
          dot(31, 1, butter, 3);
          door(25, 59);
          bush(12, 57);
          banner(45, 43);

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
              // The aperture follows a meridian over the top and down the front.
              const seam = Math.round(32 + 6 * nz);
              if (x >= seam && x <= seam + Math.round(9 * nz))
                dot(x, y, x === seam ? steel : ink);
            }
          }
          // Close the steep part of the silhouette between adjacent columns.
          for (let dy = -20; dy <= 0; dy++) {
            const half = Math.round(Math.sqrt(441 - dy * dy));
            for (const sign of [-1, 1]) dot(32 + sign * half, 37 + dy, ink);
          }
          // Recessed bearing and a narrow, stepped brass telescope barrel.
          stamp(
            36,
            28,
            [
              "..00000..",
              ".0111110.",
              "011222110",
              "012222210",
              "012222210",
              "012222210",
              "011222110",
              ".0111110.",
              "..00000..",
            ],
            [ink, steel, navy],
          );
          poly(tan, [
            [36, 28],
            [52, 12],
            [58, 18],
            [42, 34],
          ]);
          line([37, 28], [52, 13], ivory);
          line([38, 28], [52, 14], butter);
          line([39, 28], [52, 15], butter);
          line([38, 29], [53, 14], butter);
          for (const k of [0, 8]) {
            line([36 + k, 28 - k], [42 + k, 34 - k], ink);
            line([37 + k, 27 - k], [43 + k, 33 - k], shade);
          }
          stamp(
            49,
            10,
            [
              ".00000.....",
              "0122220....",
              "01233220...",
              "012433220..",
              "0123335220.",
              ".022355520.",
              "..02255520.",
              "...0222220.",
              "....00000..",
            ],
            [ink, butter, navy, blue, ivory, ink],
          );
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
          block(32, 67, 16, 6, tan, shade, butter);
          block(32, 62, 14, 25, ivory, "#db9964", tan);
          band(32, 52, 14, tan, wine);
          cap(32, 38, 17, 7, coral);
          door(23, 62);
          pane(35, 59, -1);
          slit(39, 37);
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
        case "Pines":
          fir(31, 52);
          fir(43, 59);
          fir(22, 64);
          bush(32, 61);
          bush(39, 58);
          for (const [x, y] of [
            [17, 47],
            [24, 39],
            [30, 48],
            [41, 40],
            [37, 51],
            [27, 54],
          ])
            dot(x, y, grass, 2);
          dot(32, 55, ivory, 2, 3);
          dot(30, 54, coral, 5, 2);
          break;
        case "Blossom":
          block(32, 65, 4, 22, shade, ink, tan);
          line([31, 61], [30, 47], tan);
          line([31, 59], [20, 45], ink);
          line([34, 57], [43, 44], ink);
          for (const [x, y] of [
            [23, 45],
            [35, 47],
            [30, 37],
            [18, 39],
            [40, 40],
            [31, 31],
          ]) {
            poly(wine, [
              [x - 9, y],
              [x - 5, y - 7],
              [x + 5, y - 7],
              [x + 9, y],
              [x + 4, y + 6],
              [x - 6, y + 6],
            ]);
            dot(x - 6, y - 4, pink, 12, 7);
            dot(x - 3, y - 6, pink, 7, 4);
            dot(x + 3, y + 2, "#d04673", 3, 2);
            dot(x + 5, y, "#d04673", 2, 2);
            dot(x - 5, y + 2, "#ffd2ce", 2);
            dot(x, y - 5, "#ffd2ce", 3);
            dot(x - 1, y - 4, "#ffd2ce", 2);
            dot(x + 2, y - 2, ivory);
            dot(x - 4, y - 3, ivory, 2);
          }
          for (const [x, y] of [
            [18, 44],
            [34, 43],
            [26, 35],
            [38, 37],
          ]) {
            stamp(
              x,
              y,
              [
                "..0000000...",
                ".0111121100.",
                "011221111110",
                "012111113110",
                "011111133330",
                ".0133333330.",
                "..00000000..",
              ],
              [ink, pink, ivory, wine],
            );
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
          roof(58, 22, water);
          line([20, 58], [30, 53], sky);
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
          for (let i = 0; i < 12; i++) {
            const x = 11 + ((i * 13) % 40),
              y = 53 + ((i * 7) % 11);
            dot(x, y, "#2497c8", 5);
            dot(x + 2, y - 1, night ? "#8ac7d5" : "#a6f6f4", 3);
          }
          if (kind === "Bridge") {
            line([9, 57], [40, 72], glass);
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
          block(32, 61, 16, 12, sky, glass, blue);
          block(32, 50, 18, 3, blue, glass, ivory);
          for (let i = 0; i < 3; i++) {
            line([18 + i * 5, 41 + i * 2], [30 + i * 5, 35 + i * 2], glass);
            dot(18 + i * 5, 45 + i * 2, ink, 1, 10);
            dot(19 + i * 5, 46 + i * 2, ivory, 1, 3);
          }
          wall(34, 59, 8, 9, -1, ivory);
          facade(
            36,
            51,
            ["1111", "1111", "....", "0000", "000."],
            [glass, coral],
            -1,
          );
          block(23, 63, 8, 4, tan, shade, butter);
          wall(17, 56, 12, 4, 1, tan);
          bush(9, 55);
          dot(46, 41, ink, 2, 20);
          facade(
            42,
            39,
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
            [ink, blue, ivory, glass],
            -1,
          );
          break;
        case "Market":
          block(32, 67, 18, 6, tan, shade, butter);
          for (const x of [15, 32, 48]) dot(x, x === 32 ? 45 : 36, ink, 2, 17);
          cap(32, 48, 22, 0, coral);
          for (let i = 1; i < 5; i += 2)
            poly(
              ivory,
              [
                [32, 26],
                [10 + i * 4, 37 + i * 2],
                [14 + i * 4, 39 + i * 2],
              ],
              ivory,
            );
          for (let i = 0; i < 4; i++) {
            const x = 18 + i * 8,
              y = 55 - (i % 2) * 3;
            block(x, y, 5, 3, tan, shade, [coral, orange, leaf, butter][i]);
            for (let k = 0; k < 3; k++)
              dot(x - 3 + k * 2, y - 7 + (k % 2), ivory);
          }
          band(32, 64, 17, shade, wine);
          for (let s of [-1, 1])
            for (let i = 0; i < 5; i++)
              dot(30 + s * i * 4, 47 - i * 2, i % 2 ? ivory : coral, 4, 4);
          bush(8, 56);
          banner(32, 14);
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
          // Slide and ladder
          poly(coral, [
            [32, 65],
            [46, 47],
            [52, 50],
            [38, 68],
          ]);
          line([35, 64], [47, 49], butter);
          line([37, 65], [49, 50], orange);
          for (let i = 0; i < 3; i++)
            line([45, 50 + i * 4], [51, 53 + i * 4], ink);
          dot(51, 50, blue, 2, 12);
          dot(45, 47, blue, 2, 13);
          bush(10, 56);
          bush(37, 60);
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
