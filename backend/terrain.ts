import { natureColor, size, type Kind, type Cell } from "../src/buildings.ts";

// A river flows into a scalloped bay. Reflect across the diagonal so the
// coast can face either foreground edge. Keep the camera centre buildable.
export function terrain(random = Math.random) {
  const phase = () => random() * Math.PI * 2;
  const bend = phase(),
    bay = phase(),
    woods = phase(),
    hills = phase();
  const flip = random() < 0.5,
    mirror = random() < 0.5;
  const offset = size * (0.21 + 0.08 * random()),
    amplitude = 1.5 + 0.9 * random();
  const shore = size - 7 + random() * 2;
  const tiles: (Cell & { building: Kind })[] = [];
  let previous = 0;
  for (let y = 0; y < size; y++) {
    const centre = offset + 0.085 * y + amplitude * Math.sin(y * 0.36 + bend);
    // Include the previous centre so diagonal bends always share an edge.
    const radius =
      1.05 +
      0.2 * Math.cos(0.7 * y + bend) +
      Math.max(0, y - (shore - 7)) * 0.29;
    for (let x = 0; x < size; x++) {
      const coast =
        shore -
        y -
        3.0 * Math.cos(0.33 * x + bay) -
        0.45 * Math.sin(1.1 * x + bend);
      const bank = Math.abs(x - centre) - radius;
      let building: Kind;
      if (coast <= 0 || bank <= 0 || (y && x === previous)) building = "Water";
      else if (coast < 1.35) building = "Beach";
      else {
        if (
          bank < 0.65 ||
          coast < 1.95 ||
          Math.hypot(x - (size - 1) / 2, y - (size - 1) / 2) < 4
        )
          continue;
        const cluster =
          Math.cos(0.78 * x + 0.44 * y + woods) +
          Math.sin(0.87 * y - 0.26 * x + hills);
        if (cluster + random() < 1.64) continue;
        building =
          random() < 0.16 ? "Blossom" : cluster > 1.46 ? "Pines" : "Tree";
      }
      const u = mirror ? size - 1 - x : x;
      tiles.push({ x: flip ? y : u, y: flip ? u : y, building });
    }
    previous = Math.round(centre);
  }
  return tiles;
}

// The caller supplies a city CTE returning only freshly created or claimed
// rooms. Nature participates in the normal JOIN but has no cursor session.
export const seedCity = `, author AS (
  INSERT INTO players(city_id,guest,name,color)
  SELECT id,'__nature__','Nature','${natureColor}' FROM city RETURNING id,city_id
), seeded AS (
  INSERT INTO tiles(city_id,x,y,building,player_id,edit_id)
  SELECT a.city_id,t.x,t.y,t.building,a.id,gen_random_uuid()
  FROM author a CROSS JOIN jsonb_to_recordset($2::jsonb) t(x int,y int,building text)
  ON CONFLICT DO NOTHING
) SELECT id FROM city`;
