import type pg from "pg";
import { inTransaction } from "./db.ts";
import type { DebitReplied, DebitRequested } from "./events.ts";

export type DebitResult = { outcome: DebitReplied["outcome"]; repeated: boolean };

/**
 * Takes the money, records the transfer ID and saves the reply, all in one
 * transaction. Calling it again for the same transfer changes nothing and
 * returns the first outcome.
 */
export function applyDebit(pool: pg.Pool, event: DebitRequested): Promise<DebitResult> {
  return inTransaction(pool, async (client) => {
    // The row lock makes every other change to this balance wait until we finish.
    const account = await client.query(`SELECT balance FROM ledger.accounts WHERE id = $1 FOR UPDATE`, [
      event.senderAccountId,
    ]);

    let outcome: DebitReplied["outcome"];
    if (account.rowCount === 0) outcome = "unknown_account";
    else if (BigInt(account.rows[0].balance) < BigInt(event.amount)) outcome = "insufficient_funds";
    else outcome = "debited";

    const recorded = await client.query(
      `INSERT INTO debits (transfer_id, account_id, amount, outcome)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (transfer_id) DO NOTHING`,
      [event.transferId, event.senderAccountId, event.amount, outcome],
    );
    if (recorded.rowCount === 0) {
      const first = await client.query(`SELECT outcome FROM debits WHERE transfer_id = $1`, [event.transferId]);
      return { outcome: first.rows[0].outcome, repeated: true };
    }

    if (outcome === "debited") {
      await client.query(`UPDATE ledger.accounts SET balance = balance - $2 WHERE id = $1`, [
        event.senderAccountId,
        event.amount,
      ]);
    }
    const reply: DebitReplied = {
      transferId: event.transferId,
      senderAccountId: event.senderAccountId,
      outcome,
    };
    await client.query(`INSERT INTO outbox (payload) VALUES ($1)`, [reply]);
    return { outcome, repeated: false };
  });
}
