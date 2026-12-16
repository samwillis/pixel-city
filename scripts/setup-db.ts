import { readFile } from "node:fs/promises";
import { pool } from "../backend/pool.ts";

try {
  const schema = new URL("../backend/schema.sql", import.meta.url);
  await pool.query(await readFile(schema, "utf8"));
} finally {
  await pool.end();
}
