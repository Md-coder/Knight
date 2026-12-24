import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { applyCredit } from "../src/credits.ts";
import { createPool, createTables } from "../src/db.ts";

const pool = createPool({
  host: "localhost",
  database: "testbed_test",
  user: "credit",
  password: process.env.CREDIT_DB_PASSWORD,
});
const credit = (amount: number, transferId: string = randomUUID(), receiverAccountId = "bola") =>
  applyCredit(pool, { transferId, receiverAccountId, amount });
const balance = async () =>
  Number((await pool.query(`SELECT balance FROM ledger.accounts WHERE id = 'bola'`)).rows[0].balance);
const replies = async () =>
  (await pool.query(`SELECT payload FROM outbox ORDER BY id`)).rows.map((row) => row.payload);

before(() => createTables(pool));
beforeEach(async () => {
  await pool.query("TRUNCATE credits, outbox");
  await pool.query(`UPDATE ledger.accounts SET balance = 100 WHERE id = 'bola'`);
});
after(() => pool.end());

test("the same message delivered ten times pays once and gets the same reply", async () => {
  const id = randomUUID();
  const results = await Promise.all(Array.from({ length: 10 }, () => credit(30, id)));
  assert.equal(results.filter((r) => !r.repeated).length, 1);
  assert.equal(await balance(), 130);
  const sent = await replies();
  assert.equal(sent.length, 10);
  assert.ok(sent.every((reply) => reply.transferId === id && reply.outcome === "credited"));
});

test("simultaneous credits all count", async () => {
  await Promise.all(Array.from({ length: 10 }, () => credit(30)));
  assert.equal(await balance(), 400);
});

test("an unknown account is refused, and stays refused", async () => {
  const id = randomUUID();
  assert.deepEqual(await credit(30, id, "nobody"), { outcome: "unknown_account", repeated: false });
  assert.deepEqual(await credit(30, id, "nobody"), { outcome: "unknown_account", repeated: true });
});

test("the credit service cannot read the other services' records", async () => {
  await assert.rejects(pool.query("SELECT * FROM coordinator.transfers"), /permission denied for schema/);
  await assert.rejects(pool.query("SELECT * FROM debit.debits"), /permission denied for schema/);
});
