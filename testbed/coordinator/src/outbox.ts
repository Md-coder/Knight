import type pg from "pg";
import type { CreditRequested, DebitRequested } from "./events.ts";
import { deadlineOf, type Transfer } from "./transfers.ts";

// Each function saves one message in the outbox. relay.ts sends it to Kafka.
// Call them inside the transaction that changes the transfer.

/** "Take this money from the sender, before the deadline." */
export async function askForDebit(client: pg.PoolClient, transfer: Transfer): Promise<void> {
  const message: DebitRequested = {
    action: "debit",
    transferId: transfer.id,
    senderAccountId: transfer.senderAccountId,
    amount: transfer.amount,
    deadline: deadlineOf(transfer).toISOString(),
  };
  await save(client, "debit-requested", message);
}

/** "Put the sender's money back." */
export async function askForRefund(client: pg.PoolClient, transfer: Transfer): Promise<void> {
  const message: DebitRequested = {
    action: "refund",
    transferId: transfer.id,
    senderAccountId: transfer.senderAccountId,
    amount: transfer.amount,
    deadline: null,
  };
  await save(client, "debit-requested", message);
}

/** "Pay this money to the receiver." */
export async function askForCredit(client: pg.PoolClient, transfer: Transfer): Promise<void> {
  const message: CreditRequested = {
    transferId: transfer.id,
    receiverAccountId: transfer.receiverAccountId,
    amount: transfer.amount,
  };
  await save(client, "credit-requested", message);
}

async function save(client: pg.PoolClient, topic: string, message: object): Promise<void> {
  await client.query(`INSERT INTO outbox (topic, payload) VALUES ($1, $2)`, [topic, message]);
}
