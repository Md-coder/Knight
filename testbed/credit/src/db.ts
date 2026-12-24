import { readFile } from "node:fs/promises";
import pg from "pg";
import { log } from "./log.ts";

export function createPool(connectionString = process.env.DATABASE_URL): pg.Pool {
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const pool = new pg.Pool({ connectionString });
  // Without a listener, a dropped idle connection would crash the process.
  pool.on("error", (error) => log.error(error, "postgres connection lost"));
  return pool;
}

export async function createTables(pool: pg.Pool): Promise<void> {
  await pool.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
}
