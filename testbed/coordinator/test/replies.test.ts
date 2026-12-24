import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { cancelOverdueDebits, nextCreditTry, resendCredits } from "../src/checks.ts";
import { createPool, createTables } from "../src/db.ts";
import type { CreditReplied, DebitReplied } from "../src/events.ts";
import { applyCreditReply, applyDebitReply } from "../src/replies.ts";
import { acceptTransfer, findTransfer } from "../src/transfers.ts";

const pool = createPool({
  host: "localhost",
  database: "testbed_test",
  user: "coordinator",
  password: process.env.COORDINATOR_DB_PASSWORD,
});

/** Accepts a transfer from Ada to Bola that arrived some seconds ago. */
async function transferFrom(secondsAgo: number): Promise<string> {
  const request = { senderAccountId: "ada", receiverAccountId: "bola", amount: 5000 };
  const receivedAt = new Date(Date.now() - secondsAgo * 1000);
  const result = await acceptTransfer(pool, randomUUID(), request, receivedAt);
  assert.equal(result.outcome, "accepted");
  return result.outcome === "accepted" ? result.transfer.id : "";
}
const debitReply = (transferId: string, outcome: DebitReplied["outcome"]) =>
  applyDebitReply(pool, { transferId, senderAccountId: "ada", outcome });
const creditReply = (transferId: string, outcome: CreditReplied["outcome"]) =>
  applyCreditReply(pool, { transferId, receiverAccountId: "bola", outcome });
const status = async (id: string) => (await findTransfer(pool, id))?.status;
/** What the coordinator has asked for so far, such as ["debit", "credit"]. */
const asked = async () =>
  (await pool.query("SELECT topic, payload FROM outbox ORDER BY id")).rows.map(
    ({ topic, payload }) => (topic === "credit-requested" ? "credit" : payload.action),
  );
const pretendAllSent = () => pool.query("UPDATE outbox SET published_at = clock_timestamp()");
const inSeconds = (seconds: number) => new Date(Date.now() + seconds * 1000);

before(() => createTables(pool));
beforeEach(() => pool.query("TRUNCATE transfers, outbox"));
after(() => pool.end());

test("debited, then credited: the transfer is done", async () => {
  const id = await transferFrom(0);
  assert.equal((await debitReply(id, "debited"))?.status, "debited");
  const done = await creditReply(id, "credited");
  assert.equal(done?.status, "done");
  assert.ok(done?.finishedAt);
  assert.deepEqual(await asked(), ["debit", "credit"]);
});

test("a repeated reply changes nothing", async () => {
  const id = await transferFrom(0);
  await debitReply(id, "debited");
  assert.equal(await debitReply(id, "debited"), undefined);
  await creditReply(id, "credited");
  assert.equal(await creditReply(id, "credited"), undefined);
  assert.equal(await debitReply(id, "debited"), undefined);
  assert.deepEqual(await asked(), ["debit", "credit"]);
});

test("a refused debit fails the transfer straight away", async () => {
  const id = await transferFrom(0);
  const failed = await debitReply(id, "insufficient_funds");
  assert.equal(failed?.status, "failed");
  assert.equal(failed?.failureReason, "insufficient_funds");
  assert.deepEqual(await asked(), ["debit"]);
});

test("no debit reply within 30 seconds: cancelling, not failed", async () => {
  const overdue = await transferFrom(31);
  const recent = await transferFrom(28);
  assert.deepEqual(await cancelOverdueDebits(pool), [overdue]);
  assert.equal(await status(overdue), "cancelling");
  assert.equal(await status(recent), "accepted");
  assert.equal((await findTransfer(pool, overdue))?.finishedAt, null);
});

test("cancelling, then nothing taken: failed without a refund", async () => {
  const id = await transferFrom(31);
  await cancelOverdueDebits(pool);
  const failed = await debitReply(id, "nothing_taken");
  assert.equal(failed?.status, "failed");
  assert.equal(failed?.failureReason, "no_debit_reply");
  assert.deepEqual(await asked(), ["debit"]);
});

test("cancelling, then debited: failed only after the refund, and never credited", async () => {
  const id = await transferFrom(31);
  await cancelOverdueDebits(pool);
  assert.equal((await debitReply(id, "debited"))?.status, "cancelling");
  assert.equal((await debitReply(id, "refunded"))?.status, "failed");
  assert.deepEqual(await asked(), ["debit", "refund"]);
});

test("a debit reply after 30 seconds is refunded even if the timer has not run yet", async () => {
  const id = await transferFrom(31);
  assert.equal((await debitReply(id, "debited"))?.status, "cancelling");
  assert.deepEqual(await asked(), ["debit", "refund"]);
});

test("the receiver cannot be paid: failed only after the refund", async () => {
  const id = await transferFrom(0);
  await debitReply(id, "debited");
  assert.equal((await creditReply(id, "unknown_account"))?.status, "cancelling");
  const failed = await debitReply(id, "refunded");
  assert.equal(failed?.status, "failed");
  assert.equal(failed?.failureReason, "unknown_receiver");
  assert.deepEqual(await asked(), ["debit", "credit", "refund"]);
});

test("no credit reply: ask again, waiting longer each time, until it comes", async () => {
  const id = await transferFrom(0);
  await debitReply(id, "debited");
  await pretendAllSent();
  assert.deepEqual(await resendCredits(pool, inSeconds(4)), []);
  assert.deepEqual(await resendCredits(pool, inSeconds(6)), [id]);
  await pretendAllSent();
  assert.deepEqual(await resendCredits(pool, inSeconds(15)), []);
  assert.deepEqual(await resendCredits(pool, inSeconds(17)), [id]);
  await pretendAllSent();
  assert.deepEqual(await asked(), ["debit", "credit", "credit", "credit"]);
  assert.equal((await creditReply(id, "credited"))?.status, "done");
  assert.deepEqual(await resendCredits(pool, inSeconds(600)), []);
});

test("a credit message that has not left the outbox is not repeated", async () => {
  await debitReply(await transferFrom(0), "debited");
  assert.deepEqual(await resendCredits(pool, inSeconds(600)), []);
});

test("the wait between tries stops growing at a minute", () => {
  const now = new Date();
  const waits = [1, 2, 12, 100].map((tries) => (+nextCreditTry(tries, now) - +now) / 1000);
  assert.deepEqual(waits, [5, 10, 60, 60]);
});
