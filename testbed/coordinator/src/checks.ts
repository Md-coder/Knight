import type pg from "pg";
import { inTransaction } from "./db.ts";
import { log } from "./log.ts";
import { askForCredit } from "./outbox.ts";
import { COLUMNS, PROMISE_MS, toTransfer } from "./transfers.ts";

// Some transfers get stuck because a reply never comes. Every few seconds the
// coordinator looks for them in its own records.

const CHECK_EVERY_MS = 2_000;

/**
 * No reply from the debit service in time: give up. We cannot say "failed" yet,
 * because the money may have been taken. The debit service's reply will tell us.
 */
export async function cancelOverdueDebits(pool: pg.Pool, now = new Date()): Promise<string[]> {
  const { rows } = await pool.query(
    `UPDATE transfers SET status = 'cancelling', failure_reason = 'no_debit_reply'
     WHERE status = 'accepted' AND received_at <= $1
     RETURNING id`,
    [new Date(now.getTime() - PROMISE_MS)],
  );
  return rows.map((row) => row.id);
}

/**
 * No reply from the credit service: ask again, with the same message. If the
 * receiver was already paid, the credit service only repeats its reply.
 */
export function resendCredits(pool: pg.Pool, now = new Date()): Promise<string[]> {
  return inTransaction(pool, async (client) => {
    // Skip a transfer whose last message is still in the outbox: it has not
    // even been sent yet, so there is nothing to repeat.
    const { rows } = await client.query(
      `SELECT ${COLUMNS}, credit_tries FROM transfers
       WHERE status = 'debited' AND credit_resend_at <= $1
         AND NOT EXISTS (
           SELECT 1 FROM outbox
           WHERE topic = 'credit-requested' AND published_at IS NULL
             AND payload->>'transferId' = transfers.id::text)
       FOR UPDATE`,
      [now],
    );
    for (const row of rows) {
      const tries = row.credit_tries + 1;
      await askForCredit(client, toTransfer(row));
      await client.query(`UPDATE transfers SET credit_tries = $2, credit_resend_at = $3 WHERE id = $1`, [
        row.id,
        tries,
        nextCreditTry(tries, now),
      ]);
    }
    return rows.map((row) => row.id);
  });
}

/** Wait 5 seconds after the first try, 10 after the second, and so on, up to a minute. */
export function nextCreditTry(tries: number, now = new Date()): Date {
  const seconds = Math.min(5 * tries, 60);
  return new Date(now.getTime() + seconds * 1000);
}

/** Runs both checks on a timer until the returned function is called. */
export function startChecks(pool: pg.Pool): () => Promise<void> {
  let current: Promise<void> | undefined;

  const timer = setInterval(() => {
    // If the last round is still running, wait for the next tick.
    current ??= check(pool)
      .catch((error) => log.error(error, "transfer check failed, will try again"))
      .finally(() => (current = undefined));
  }, CHECK_EVERY_MS);

  return async () => {
    clearInterval(timer);
    await current;
  };
}

async function check(pool: pg.Pool): Promise<void> {
  for (const transferId of await cancelOverdueDebits(pool)) {
    log.warn({ transferId }, "no reply from debit service, cancelling transfer");
  }
  for (const transferId of await resendCredits(pool)) {
    log.warn({ transferId }, "no reply from credit service, asking again");
  }
}
