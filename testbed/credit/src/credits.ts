import type pg from "pg";
import { inTransaction } from "./db.ts";
import type { CreditReplied, CreditRequested } from "./events.ts";

type Outcome = CreditReplied["outcome"];
export type Result = { outcome: Outcome; repeated: boolean };

/**
 * Pays the receiver. The balance, our own record of the transfer and the reply
 * change in one transaction: all of them, or none.
 *
 * There is no deadline. The sender has already paid, so a late credit is still
 * better than none.
 */
export function applyCredit(pool: pg.Pool, event: CreditRequested): Promise<Result> {
  return inTransaction(pool, async (client) => {
    // Every other change to this balance waits until our transaction ends.
    const account = await client.query(`SELECT id FROM ledger.accounts WHERE id = $1 FOR UPDATE`, [
      event.receiverAccountId,
    ]);

    // The coordinator asks again when it hears nothing. If we handled this
    // transfer before, pay nothing and give the same answer again.
    const earlier = await client.query(`SELECT outcome FROM credits WHERE transfer_id = $1`, [
      event.transferId,
    ]);
    if (earlier.rows[0]) {
      const { outcome } = earlier.rows[0];
      await saveReply(client, event, outcome);
      return { outcome, repeated: true };
    }

    const outcome: Outcome = account.rows[0] ? "credited" : "unknown_account";
    if (outcome === "credited") {
      await client.query(`UPDATE ledger.accounts SET balance = balance + $2 WHERE id = $1`, [
        event.receiverAccountId,
        event.amount,
      ]);
    }
    await client.query(
      `INSERT INTO credits (transfer_id, account_id, amount, outcome) VALUES ($1, $2, $3, $4)`,
      [event.transferId, event.receiverAccountId, event.amount, outcome],
    );
    await saveReply(client, event, outcome);
    return { outcome, repeated: false };
  });
}

async function saveReply(client: pg.PoolClient, event: CreditRequested, outcome: Outcome): Promise<void> {
  const reply: CreditReplied = {
    transferId: event.transferId,
    receiverAccountId: event.receiverAccountId,
    outcome,
  };
  await client.query(`INSERT INTO outbox (payload) VALUES ($1)`, [reply]);
}
