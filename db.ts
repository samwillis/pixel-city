import pg from "pg";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const url = new URL(process.env.DATABASE_URL!);
url.searchParams.set("sslmode", "verify-full");
export const pool = new pg.Pool({
  connectionString: url.href,
  connectionTimeoutMillis: 10000,
});
pool.on("error", (e) => console.error(e.message));
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await pool.query(readFileSync("schema.sql", "utf8"));
  await pool.end();
}
