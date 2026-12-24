import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { createPool, createTables } from "../src/db.ts";
import { applyDebit, applyRefund } from "../src/debits.ts";

const pool = createPool({
  host: "localhost",
  database: "testbed_test",
  user: "debit",
  password: process.env.DEBIT_DB_PASSWORD,
});
const soon = () => new Date(Date.now() + 30_000).toISOString();
const debit = (
  amount: number,
  transferId: string = randomUUID(),
  senderAccountId = "ada",
  deadline = soon(),
) => applyDebit(pool, { action: "debit", transferId, senderAccountId, amount, deadline });
const refund = (amount: number, transferId: string) =>
  applyRefund(pool, { action: "refund", transferId, senderAccountId: "ada", amount, deadline: null });
const setBalance = (balance: number) =>
  pool.query(`UPDATE ledger.accounts SET balance = $1 WHERE id = 'ada'`, [balance]);
const balance = async () =>
  Number((await pool.query(`SELECT balance FROM ledger.accounts WHERE id = 'ada'`)).rows[0].balance);
const replies = async () =>
  (await pool.query(`SELECT payload FROM outbox ORDER BY id`)).rows.map((row) => row.payload);

before(() => createTables(pool));
beforeEach(async () => {
  await pool.query("TRUNCATE debits, outbox");
  await setBalance(100);
});
after(() => pool.end());

test("the same event delivered ten times debits once and gets the same reply", async () => {
  const id = randomUUID();
  const results = await Promise.all(Array.from({ length: 10 }, () => debit(30, id)));
  assert.ok(results.every((r) => r.outcome === "debited"));
  assert.equal(results.filter((r) => !r.repeated).length, 1);
  assert.equal(await balance(), 70);
  const sent = await replies();
  assert.equal(sent.length, 10);
  assert.ok(sent.every((reply) => reply.transferId === id && reply.outcome === "debited"));
});

test("simultaneous debits cannot overdraw the account", async () => {
  const results = await Promise.all(Array.from({ length: 10 }, () => debit(30)));
  assert.equal(results.filter((r) => r.outcome === "debited").length, 3);
  assert.equal(await balance(), 10);
});

test("a refused debit stays refused, even after a top-up", async () => {
  const id = randomUUID();
  assert.deepEqual(await debit(500, id), { outcome: "insufficient_funds", repeated: false });
  await setBalance(1000);
  assert.deepEqual(await debit(500, id), { outcome: "insufficient_funds", repeated: true });
  assert.equal(await balance(), 1000);
});

test("an unknown account is refused", async () => {
  assert.equal((await debit(1, randomUUID(), "nobody")).outcome, "unknown_account");
});

const past = () => new Date(Date.now() - 1).toISOString();

test("a debit read after its deadline takes nothing", async () => {
  const id = randomUUID();
  assert.equal((await debit(30, id, "ada", past())).outcome, "nothing_taken");
  assert.equal(await balance(), 100);
  assert.deepEqual(await replies(), [{ transferId: id, senderAccountId: "ada", outcome: "nothing_taken" }]);
});

test("a repeat read after the deadline still says the money was taken", async () => {
  const id = randomUUID();
  await debit(30, id);
  assert.deepEqual(await debit(30, id, "ada", past()), { outcome: "debited", repeated: true });
  assert.equal(await balance(), 70);
});

test("a refund puts the money back, once", async () => {
  const id = randomUUID();
  await debit(30, id);
  const results = await Promise.all(Array.from({ length: 5 }, () => refund(30, id)));
  assert.ok(results.every((r) => r.outcome === "refunded"));
  assert.equal(await balance(), 100);
  // The first debit message turning up again must not take the money again.
  assert.equal((await debit(30, id)).outcome, "refunded");
  assert.equal(await balance(), 100);
});

test("nothing is refunded when nothing was taken", async () => {
  const id = randomUUID();
  await debit(500, id);
  assert.equal((await refund(500, id)).outcome, "insufficient_funds");
  assert.equal(await balance(), 100);
  await assert.rejects(refund(30, randomUUID()), /never handled/);
});

test("the debit service cannot read the coordinator's records", async () => {
  await assert.rejects(pool.query("SELECT * FROM coordinator.transfers"), /permission denied for schema/);
});
