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

/** Runs `work` in one transaction: everything commits, or nothing does. */
export async function inTransaction<T>(
  pool: pg.Pool,
  work: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  let broken: Error | undefined;
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch((e: Error) => (broken = e));
    throw error;
  } finally {
    client.release(broken);
  }
}
