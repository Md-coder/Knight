import type pg from "pg";
import { log } from "./log.ts";

export type Producer<Event> = {
  /** Resolves only once Kafka has the event. Rejects if it does not. */
  publish(event: Event): Promise<void>;
  close(): Promise<void>;
};

const BATCH_SIZE = 100;
const POLL_MS = 500;

/**
 * Publishes one topic's waiting outbox rows, oldest first. A row is marked published only
 * after Kafka has it, so a crash in between sends the event twice, never zero
 * times. It stops at the first failure, which keeps the order.
 * Run one relay per topic: two would publish the same rows.
 */
export async function publishWaiting<Event>(
  pool: pg.Pool,
  topic: string,
  producer: Producer<Event>,
): Promise<number> {
  const { rows } = await pool.query(
    `SELECT id, payload FROM outbox
     WHERE topic = $1 AND published_at IS NULL
     ORDER BY id LIMIT $2`,
    [topic, BATCH_SIZE],
  );
  for (const row of rows) {
    await producer.publish(row.payload);
    await pool.query(`UPDATE outbox SET published_at = clock_timestamp() WHERE id = $1`, [row.id]);
  }
  return rows.length;
}

/** Keeps publishing until the returned function is called. */
export function startRelay<Event>(
  pool: pg.Pool,
  topic: string,
  producer: Producer<Event>,
): () => Promise<void> {
  const stop = new AbortController();
  const finished = (async () => {
    while (!stop.signal.aborted) {
      const published = await publishWaiting(pool, topic, producer).catch((error: Error) => {
        log.error(error, "could not publish from the outbox, will try again");
        return 0;
      });
      if (published < BATCH_SIZE) await pause(POLL_MS, stop.signal);
    }
  })();
  return () => {
    stop.abort();
    return finished;
  };
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), resolve()), { once: true });
  });
}
