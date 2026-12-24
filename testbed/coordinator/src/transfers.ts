import { randomUUID } from "node:crypto";
import type pg from "pg";
import { inTransaction } from "./db.ts";
import type { DebitReplied, DebitRequested } from "./events.ts";

export type TransferRequest = {
  senderAccountId: string;
  receiverAccountId: string;
  amount: number;
};

export type Transfer = TransferRequest & {
  id: string;
  status: string;
  failureReason: string | null;
  receivedAt: string;
  finishedAt: string | null;
};

export type AcceptResult =
  | { outcome: "accepted" | "replayed"; transfer: Transfer }
  | { outcome: "key_reused" };

const COLUMNS = `id, sender_account_id, receiver_account_id, amount, status,
  failure_reason, received_at, finished_at`;

/**
 * Saves the transfer and its outbox row in one transaction. A repeated
 * idempotency key returns the first transfer and creates nothing.
 */
export function acceptTransfer(
  pool: pg.Pool,
  idempotencyKey: string,
  request: TransferRequest,
  receivedAt: Date,
): Promise<AcceptResult> {
  return inTransaction(pool, async (client) => {
    const inserted = await client.query(
      `INSERT INTO transfers (id, idempotency_key, sender_account_id, receiver_account_id, amount, received_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (idempotency_key) DO NOTHING
       RETURNING ${COLUMNS}`,
      [
        randomUUID(),
        idempotencyKey,
        request.senderAccountId,
        request.receiverAccountId,
        request.amount,
        receivedAt,
      ],
    );

    if (inserted.rowCount === 0) {
      const existing = await client.query(
        `SELECT ${COLUMNS} FROM transfers WHERE idempotency_key = $1`,
        [idempotencyKey],
      );
      const transfer = toTransfer(existing.rows[0]);
      const sameRequest =
        transfer.senderAccountId === request.senderAccountId &&
        transfer.receiverAccountId === request.receiverAccountId &&
        transfer.amount === request.amount;
      return sameRequest ? { outcome: "replayed", transfer } : { outcome: "key_reused" };
    }

    const transfer = toTransfer(inserted.rows[0]);
    const event: DebitRequested = {
      transferId: transfer.id,
      senderAccountId: transfer.senderAccountId,
      amount: transfer.amount,
    };
    await client.query(`INSERT INTO outbox (payload) VALUES ($1)`, [event]);
    return { outcome: "accepted", transfer };
  });
}

/**
 * Moves a transfer on after the debit service replies. A refused debit moved no
 * money, so the transfer fails straight away. Kafka can deliver a reply twice:
 * only the first one changes anything, and later ones return undefined.
 */
export async function applyDebitReply(pool: pg.Pool, reply: DebitReplied): Promise<Transfer | undefined> {
  // Next step, with the credit path: a debited transfer also asks for the credit.
  const debited = reply.outcome === "debited";
  const { rows } = await pool.query(
    `UPDATE transfers SET status = $2, failure_reason = $3, finished_at = $4
     WHERE id = $1 AND status = 'accepted'
     RETURNING ${COLUMNS}`,
    debited
      ? [reply.transferId, "debited", null, null]
      : [reply.transferId, "failed", reply.outcome, new Date()],
  );
  return rows[0] && toTransfer(rows[0]);
}

export async function findTransfer(pool: pg.Pool, id: string): Promise<Transfer | undefined> {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM transfers WHERE id = $1`, [id]);
  return rows[0] && toTransfer(rows[0]);
}

function toTransfer(row: any): Transfer {
  return {
    id: row.id,
    senderAccountId: row.sender_account_id,
    receiverAccountId: row.receiver_account_id,
    amount: Number(row.amount), // pg returns bigint as a string
    status: row.status,
    failureReason: row.failure_reason,
    receivedAt: row.received_at.toISOString(),
    finishedAt: row.finished_at?.toISOString() ?? null,
  };
}
