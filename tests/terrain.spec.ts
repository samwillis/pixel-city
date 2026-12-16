import { test, expect } from "@playwright/test";
import { terrain } from "../backend/terrain";
import { size, key } from "../src/buildings";

test("random landscapes have a connected river, beach, woods and build space", () => {
  let seed = 3267;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const layouts = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const tiles = terrain(random);
    const water = tiles.filter((t) => t.building === "Water");
    layouts.add(water.map(key).join("|"));
    expect(new Set(tiles.map(key)).size).toEqual(tiles.length);
    expect(tiles.length).toBeLessThan((size * size) / 2);
    expect(tiles.some((t) => t.building === "Beach")).toBeTruthy();
    expect(tiles.some((t) => t.building === "Tree")).toBeTruthy();
    expect(tiles.some((t) => t.x === size / 2 && t.y === size / 2)).toBeFalsy();
    const remaining = new Set(water.map(key));
    const stack = [water[0] as { x: number; y: number }];
    while (stack.length) {
      const p = stack.pop()!;
      if (!remaining.delete(key(p))) continue;
      const { x, y } = p;
      stack.push(
        { x: x + 1, y },
        { x: x - 1, y },
        { x, y: y - 1 },
        { x, y: y + 1 },
      );
    }
    expect(remaining.size).toBe(0);
    expect(
      ["x", "y"].some(
        (axis) => new Set(water.map((t) => t[axis as "x" | "y"])).size === size,
      ),
    ).toBeTruthy();
  }
  expect(layouts.size).toEqual(100);
});
