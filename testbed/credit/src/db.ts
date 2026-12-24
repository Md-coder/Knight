import { readFile } from "node:fs/promises";
import pg from "pg";
import { log } from "./log.ts";

/** Connects using PGHOST, PGDATABASE, PGUSER and PGPASSWORD, unless told otherwise. */
export function createPool(config: pg.PoolConfig = {}): pg.Pool {
  const pool = new pg.Pool(config);
  // Without a listener, a dropped idle connection would crash the process.
  pool.on("error", (error) => log.error(error, "postgres connection lost"));
  return pool;
}

export async function createTables(pool: pg.Pool): Promise<void> {
  await pool.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
}
