import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { pool } from "./backend/pool.ts";
export { pool };
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await pool.query(readFileSync("schema.sql", "utf8"));
  await pool.end();
}
