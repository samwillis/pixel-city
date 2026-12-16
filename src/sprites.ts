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
        poly(shade, [
          [x, y],
          [x, y - r - h],
          [x + r, y - r / 2],
        ]);
        line([x - r + 2, y - r / 2], [x, y - r - h + 2], butter);
        for (let j = 4; j < r - 1; j += 4) {
          const end = y - r - h + Math.floor((j * (r / 2 + h)) / r);
          line([x + j, end + 2], [x + j, y - Math.ceil(j / 2) - 1], wine);
        }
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
        }
      }
      function clock(x: number, y: number) {
        stamp(
          x - 4,
          y - 4,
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
        wall(12, 56, 10, 9, 1, glass);
        dot(14, 49, sky, 3, 3);
        door(24, 65);
        pane(35, 62, -1);
        pane(44, 58, -1);
        block(32, 53, 24, 3, c, dark, c);
        if (kind === "Diner" || kind === "Bookshop") {
          wall(10, 45, 22, 4, 1, c);
          line([11, 43], [31, 53], ivory);
          wall(14, 56, 5, 4, 1, butter);
        } else
          for (let i = 0; i < 5; i++)
            wall(
              8 + 4 * i,
              48 + 2 * i,
              4,
              5,
              1,
              i % 2 ? ivory : c,
              i % 2 ? butter : dark,
            );
        line([8, 49], [28, 59], ink);
        banner(44, 29);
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
          cap(32, 54, 24, barn ? 5 : 11, barn ? glass : pine);
          if (barn) {
            wall(16, 60, 12, 12, 1, wine);
            line([16, 48], [28, 66], ivory);
            line([16, 60], [28, 54], ivory);
            wall(35, 63, 12, 6, -1, shade);
            dot(36, 58, butter, 2, 3);
            block(44, 65, 6, 4, butter, orange, ivory);
          } else {
            for (let y = 49; y < 60; y += 3) line([13, y], [31, y + 9], shade);
            pane(14, 55, 1);
            door();
            pane(38, 60, -1);
            fir(50, 60);
            block(40, 35, 4, 10, tan, wine, ink);
          }
          banner(10, 45);
          break;
        }
        case "Townhouse":
          block(32, 69, 20, 30, "#e58472", wine, ivory);
          floor(50);
          floor(61);
          block(32, 39, 22, 3, ivory, tan, shade);
          block(43, 30, 4, 6, coral, wine, ink);
          door();
          bush(12, 55);
          banner(20, 14);
          break;
        case "Villa":
          block(32, 65, 22, 12, ivory, "#dfac97", butter);
          block(32, 53, 16, 12, ivory, tan, coral);
          cap(32, 42, 18, 1, coral);
          wall(19, 43, 10, 6, 1, glass);
          wall(35, 48, 10, 6, -1, glass);
          wall(12, 53, 16, 8, 1, sky);
          door(24, 60);
          pane(36, 60, -1);
          poly(water, [
            [29, 67],
            [43, 60],
            [49, 63],
            [35, 70],
          ]);
          bush(8, 54);
          banner(49, 33);
          break;
        case "Bakery":
          shop(orange, wine);
          stamp(
            21,
            29,
            [
              ".....00000000...",
              "...00112112110..",
              "..011112112110..",
              ".011211111110...",
              "011121111100....",
              "0111111100......",
              ".0000000........",
            ],
            [ink, butter, tan],
          );
          bush(39, 61);
          break;
        case "Grocer":
          shop(leaf, pine);
          stamp(
            24,
            25,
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
          for (const [x, y] of [
            [25, 31],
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
          for (let i = 0; i < 4; i++)
            wall(
              18 + 5 * i,
              37 + (i % 2),
              5,
              10 + (i % 3),
              1,
              [wine, blue, orange, pine][i],
            );
          line([19, 34], [37, 34], butter);
          break;
        case "Diner":
          shop(coral, wine);
          block(30, 39, 10, 4, orange, wine, butter);
          block(30, 35, 10, 3, leaf, pine, coral);
          block(30, 32, 10, 4, butter, tan, orange);
          dot(28, 24, ivory, 2);
          dot(33, 25, ivory);
          break;
        case "Clinic":
          block(32, 69, 20, 27, ivory, "#91b1cf", ivory);
          floor(59);
          wall(14, 47, 16, 7, 1, blue);
          wall(34, 54, 16, 7, -1, blue);
          block(32, 42, 22, 3, ivory, glass, ivory);
          door();
          dot(29, 21, coral, 6, 14);
          dot(24, 26, coral, 16, 5);
          banner(45, 16);
          break;
        case "School":
          block(32, 69, 22, 22, butter, tan, ivory);
          floor(58);
          cap(32, 48, 24, 0, blue);
          door();
          block(22, 43, 8, 12, ivory, tan, blue);
          clock(20, 33);
          banner(41, 20);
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
          block(41, 45, 10, 20, coral, wine, ivory);
          pane(34, 37, 1);
          pane(35, 60, -1);
          pane(44, 56, -1);
          block(41, 22, 4, 4, butter, coral, coral);
          banner(12, 26);
          break;
        case "Station":
          block(32, 66, 24, 14, ivory, glass, blue);
          roof(38, 22, sky);
          for (const x of [12, 22]) wall(x, 55 + (x - 12) / 2, 8, 10, 1, glass);
          block(32, 52, 26, 3, blue, glass, sky);
          clock(24, 38);
          pane(36, 59, -1);
          pane(45, 55, -1);
          line([11, 60], [33, 71], ink);
          line([13, 59], [35, 70], ink);
          banner(44, 18);
          break;
        case "Library":
        case "Museum": {
          const museum = kind === "Museum";
          block(32, 69, 22, 19, museum ? ivory : tan, shade, butter);
          block(32, 69, 24, 3, ivory, tan, butter);
          for (let i = 0; i < 4; i++) {
            wall(11 + i * 6, 56 + i * 3, 3, 14, 1, ivory);
            wall(
              34 + i * 5,
              65 - i * 2 - 1,
              2,
              14,
              -1,
              museum ? butter : glass,
            );
          }
          block(32, 50, 24, 3, ivory, tan, ivory);
          cap(32, 47, 24, museum ? 3 : 0, museum ? butter : wine);
          if (!museum) clock(31, 28);
          banner(12, 26);
          break;
        }
        case "Lighthouse":
        case "Clock tower": {
          const light = kind === "Lighthouse";
          block(32, 65, 14, 6, shade, ink, tan);
          for (let i = 0; i < 4; i++)
            block(
              32,
              60 - 9 * i,
              10,
              9,
              light ? (i % 2 ? ivory : coral) : tan,
              light ? (i % 2 ? tan : wine) : shade,
              ivory,
            );
          block(32, 29, 14, 3, ink, shade, ivory);
          block(32, 26, 10, 10, butter, orange, ivory);
          if (light) {
            dot(25, 15, ivory, 4, 6);
            dot(34, 15, ivory, 4, 6);
          } else {
            clock(27, 18);
            clock(37, 18);
          }
          cap(32, 17, 12, 2, light ? coral : pine);
          door(25, 61);
          bush(12, 57);
          banner(45, 43);
          break;
        }
        case "Castle":
          block(32, 68, 20, 18, "#bbc0d6", glass, shade);
          door();
          for (const [x, y] of [
            [31, 51],
            [14, 61],
            [46, 61],
          ]) {
            block(x, y, 9, 26, "#c7c3d8", "#78729e", ivory);
            cap(x, y - 25, 10, 6, blue);
            dot(x - 5, y - 21, ink, 2, 6);
            dot(x + 3, y - 21, ink, 2, 6);
          }
          banner(31, 0);
          break;
        case "Observatory":
          block(32, 67, 20, 14, blue, shade, ivory);
          door();
          block(32, 54, 22, 4, ivory, glass, lilac);
          for (let y = 0; y <= 16; y++) {
            const r = Math.floor(Math.sqrt(256 - y * y));
            dot(32 - r, 39 - y, ink, r * 2 + 1, 1);
            if (r > 1) dot(33 - r, 39 - y, ivory, r * 2 - 1);
            if (r > 4) dot(30, 39 - y, blue, 6);
          }
          poly(glass, [
            [32, 32],
            [44, 16],
            [51, 21],
            [37, 36],
          ]);
          line([44, 16], [51, 21], sky);
          banner(12, 32);
          break;
        case "Pagoda":
          for (let i = 0; i < 3; i++) {
            const r = 18 - i * 4,
              y = 68 - i * 16;
            block(32, y, r, 13, coral, wine, butter);
            wall(34, y - 3, 5, 6, -1, butter);
            cap(32, y - 11, r + 5, 0, pine);
            line([27 - r, y - 14 - r / 2], [32, y - 11], butter);
          }
          banner(32, 0);
          break;
        case "Windmill":
          block(32, 67, 14, 28, ivory, tan, coral);
          cap(32, 40, 16, 6, coral);
          door();
          for (const [a, b] of [
            [1, 2],
            [2, -1],
            [-1, -2],
            [-2, 1],
          ]) {
            const blade = (r: number, t: number): Point => [
              24 + a * r - b * t,
              37 + b * r + a * t,
            ];
            line(blade(0, 0), blade(9, 0), ink);
            poly(ivory, [blade(3, 0), blade(9, 0), blade(9, 2), blade(3, 2)]);
          }
          pane(35, 60, -1);
          banner(46, 40);
          dot(22, 35, wine, 5, 5);
          bush(37, 59);
          break;
        case "Pines":
          fir(31, 52);
          fir(43, 59);
          fir(22, 64);
          bush(32, 61);
          break;
        case "Blossom":
          block(32, 65, 4, 22, shade, ink, tan);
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
          for (let i = 0; i < 9; i++)
            dot(14 + ((i * 13) % 32), 51 + ((i * 5) % 16), sky, 5);
          if (kind === "Bridge") {
            poly(tan, [
              [8, 53],
              [24, 45],
              [56, 61],
              [40, 69],
            ]);
            for (let x = 8; x < 40; x += 4)
              line([x, 53 + (x - 8) / 2], [x + 16, 45 + (x - 8) / 2], shade);
            for (let i = 0; i <= 4; i++) dot(8 + i * 8, 47 + i * 4, ink, 2, 8);
            line([8, 47], [41, 63], wine);
          }
          break;
        case "Bus stop":
          roof(58, 28, "#c6b8a6");
          block(32, 61, 16, 12, sky, glass, blue);
          block(32, 50, 18, 3, blue, glass, ivory);
          block(23, 63, 8, 4, tan, shade, butter);
          dot(46, 41, ink, 2, 20);
          dot(42, 37, ink, 10, 10);
          dot(43, 38, blue, 8, 8);
          dot(44, 40, ivory, 6, 3);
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
          for (let i = 0; i < 8; i++)
            dot(17 + i * 4, 51 + (i % 4), [coral, orange, leaf][i % 3], 3, 3);
          break;
        case "Playground":
          roof(58, 25, butter);
          for (const x of [16, 36]) {
            line([x, 58], [x + 5, 38], ink);
            line([x + 10, 58], [x + 5, 38], ink);
          }
          dot(21, 37, coral, 22, 3);
          dot(28, 40, shade, 1, 13);
          dot(35, 40, shade, 1, 13);
          dot(27, 52, blue, 10, 3);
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
