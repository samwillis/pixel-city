import pg from "pg";
import { attachDatabasePool } from "@neon/functions";
const url = new URL(process.env.DATABASE_URL!);
if (url.searchParams.get("sslmode") === "require")
  url.searchParams.set("sslmode", "verify-full");
export const pool = new pg.Pool({
  connectionString: url.href,
  max: 5,
  connectionTimeoutMillis: 10000,
});
attachDatabasePool(pool);
