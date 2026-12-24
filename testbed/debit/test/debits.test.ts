import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { createPool, createTables } from "../src/db.ts";
import { applyDebit } from "../src/debits.ts";

const pool = createPool({
  host: "localhost",
  database: "testbed_test",
  user: "debit",
  password: process.env.DEBIT_DB_PASSWORD,
});
const debit = (amount: number, transferId: string = randomUUID(), senderAccountId = "ada") =>
  applyDebit(pool, { transferId, senderAccountId, amount });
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

test("the same event delivered ten times debits once and replies once", async () => {
  const id = randomUUID();
  const results = await Promise.all(Array.from({ length: 10 }, () => debit(30, id)));
  assert.ok(results.every((r) => r.outcome === "debited"));
  assert.equal(results.filter((r) => !r.repeated).length, 1);
  assert.equal(await balance(), 70);
  assert.deepEqual(await replies(), [{ transferId: id, senderAccountId: "ada", outcome: "debited" }]);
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
  assert.equal((await replies()).length, 1);
});

test("an unknown account is refused", async () => {
  assert.equal((await debit(1, randomUUID(), "nobody")).outcome, "unknown_account");
});

test("the debit service cannot read the coordinator's records", async () => {
  await assert.rejects(pool.query("SELECT * FROM coordinator.transfers"), /permission denied for schema/);
});
