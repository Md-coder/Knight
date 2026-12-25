import type pg from "pg";
import { inTransaction } from "./db.ts";
import type { DebitReplied, DebitRequested } from "./events.ts";

type Outcome = DebitReplied["outcome"];
export type Result = { outcome: Outcome; repeated: boolean };

// In both functions, the balance, our own record of the transfer and the reply
// change in one transaction: all of them, or none.

/** Takes the sender's money, unless it is too late or the debit has to be refused. */
export function applyDebit(pool: pg.Pool, event: DebitRequested): Promise<Result> {
  return inTransaction(pool, async (client) => {
    const balance = await lockBalance(client, event.senderAccountId);

    // Kafka can deliver a message twice. If we handled this transfer before,
    // move no money and give the same answer again.
    const earlier = await findOutcome(client, event.transferId);
    if (earlier) {
      await saveReply(client, event, earlier);
      return { outcome: earlier, repeated: true };
    }

    const tooLate = event.deadline !== null && new Date() >= new Date(event.deadline);
    let outcome: Outcome;
    if (tooLate) outcome = "nothing_taken";
    else if (balance === undefined) outcome = "unknown_account";
    else if (balance < BigInt(event.amount)) outcome = "insufficient_funds";
    else outcome = "debited";

    if (outcome === "debited") await changeBalance(client, event.senderAccountId, -event.amount);
    await client.query(
      `INSERT INTO debits (transfer_id, account_id, amount, outcome) VALUES ($1, $2, $3, $4)`,
      [event.transferId, event.senderAccountId, event.amount, outcome],
    );
    await saveReply(client, event, outcome);
    return { outcome, repeated: false };
  });
}

/** Puts back the money that this transfer took. It can only happen once. */
export function applyRefund(pool: pg.Pool, event: DebitRequested): Promise<Result> {
  return inTransaction(pool, async (client) => {
    await lockBalance(client, event.senderAccountId);

    const earlier = await findOutcome(client, event.transferId);
    if (!earlier) throw new Error(`refund for a transfer we never handled: ${event.transferId}`);
    if (earlier !== "debited") {
      // Already refunded, or nothing was ever taken.
      await saveReply(client, event, earlier);
      return { outcome: earlier, repeated: true };
    }

    // Give back what we recorded taking, whatever the message says.
    const { rows } = await client.query(
      `UPDATE debits SET outcome = 'refunded', refunded_at = clock_timestamp()
       WHERE transfer_id = $1 RETURNING account_id, amount`,
      [event.transferId],
    );
    await changeBalance(client, rows[0].account_id, Number(rows[0].amount));
    await saveReply(client, event, "refunded");
    return { outcome: "refunded", repeated: false };
  });
}

/** Reads a balance. Every other change to it waits until our transaction ends. */
async function lockBalance(client: pg.PoolClient, accountId: string): Promise<bigint | undefined> {
  const { rows } = await client.query(`SELECT balance FROM ledger.accounts WHERE id = $1 FOR UPDATE`, [
    accountId,
  ]);
  return rows[0] && BigInt(rows[0].balance);
}

async function changeBalance(client: pg.PoolClient, accountId: string, change: number): Promise<void> {
  await client.query(`UPDATE ledger.accounts SET balance = balance + $2 WHERE id = $1`, [accountId, change]);
}

async function findOutcome(client: pg.PoolClient, transferId: string): Promise<Outcome | undefined> {
  const { rows } = await client.query(`SELECT outcome FROM debits WHERE transfer_id = $1`, [transferId]);
  return rows[0]?.outcome;
}

async function saveReply(client: pg.PoolClient, event: DebitRequested, outcome: Outcome): Promise<void> {
  const reply: DebitReplied = {
    transferId: event.transferId,
    senderAccountId: event.senderAccountId,
    outcome,
  };
  await client.query(`INSERT INTO outbox (payload) VALUES ($1)`, [reply]);
}
