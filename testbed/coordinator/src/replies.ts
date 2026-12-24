import type pg from "pg";
import { nextCreditTry } from "./checks.ts";
import { inTransaction } from "./db.ts";
import type { CreditReplied, DebitReplied } from "./events.ts";
import { askForCredit, askForRefund } from "./outbox.ts";
import { COLUMNS, deadlineOf, lockTransfer, toTransfer, type Transfer } from "./transfers.ts";

// What the coordinator does when a reply arrives. Kafka can deliver the same
// reply twice. A reply that no longer fits the transfer's status changes
// nothing, and the function returns undefined.

export function applyDebitReply(pool: pg.Pool, reply: DebitReplied): Promise<Transfer | undefined> {
  return inTransaction(pool, async (client) => {
    const transfer = await lockTransfer(client, reply.transferId);
    if (!transfer) return undefined;
    const { status } = transfer;
    if (status !== "accepted" && status !== "cancelling") return undefined;

    // Refused, refunded or too late: the sender has their money, so we can finish.
    if (reply.outcome !== "debited") {
      return fail(client, transfer, transfer.failureReason ?? reply.outcome);
    }

    // The money was taken in time: pay the receiver next.
    const inTime = new Date() < deadlineOf(transfer);
    if (status === "accepted" && inTime) {
      await askForCredit(client, transfer);
      return markDebited(client, transfer);
    }

    // The money was taken, but we have given up waiting: give it back. The
    // transfer fails only when the debit service replies "refunded".
    await askForRefund(client, transfer);
    return markCancelling(client, transfer, "no_debit_reply");
  });
}

export function applyCreditReply(pool: pg.Pool, reply: CreditReplied): Promise<Transfer | undefined> {
  return inTransaction(pool, async (client) => {
    const transfer = await lockTransfer(client, reply.transferId);
    if (!transfer || transfer.status !== "debited") return undefined;

    if (reply.outcome === "credited") return markDone(client, transfer);

    // The receiver can never be paid, so the sender gets their money back.
    await askForRefund(client, transfer);
    return markCancelling(client, transfer, "unknown_receiver");
  });
}

function markDebited(client: pg.PoolClient, transfer: Transfer) {
  return update(client, transfer, `status = 'debited', credit_tries = 1, credit_resend_at = $2`, [
    nextCreditTry(1),
  ]);
}

function markCancelling(client: pg.PoolClient, transfer: Transfer, reason: string) {
  return update(client, transfer, `status = 'cancelling', failure_reason = $2`, [
    transfer.failureReason ?? reason,
  ]);
}

function markDone(client: pg.PoolClient, transfer: Transfer) {
  return update(client, transfer, `status = 'done', finished_at = $2`, [new Date()]);
}

function fail(client: pg.PoolClient, transfer: Transfer, reason: string) {
  return update(client, transfer, `status = 'failed', failure_reason = $2, finished_at = $3`, [
    reason,
    new Date(),
  ]);
}

async function update(client: pg.PoolClient, transfer: Transfer, changes: string, values: unknown[]) {
  const { rows } = await client.query(
    `UPDATE transfers SET ${changes} WHERE id = $1 RETURNING ${COLUMNS}`,
    [transfer.id, ...values],
  );
  return toTransfer(rows[0]);
}
