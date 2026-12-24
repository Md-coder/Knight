import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { createPool, createTables } from "../src/db.ts";
import type { DebitRequested } from "../src/events.ts";
import { publishWaiting } from "../src/relay.ts";
import { createServer } from "../src/server.ts";
import { applyDebitReply, findTransfer } from "../src/transfers.ts";

const pool = createPool({
  host: "localhost",
  database: "testbed_test",
  user: "coordinator",
  password: process.env.COORDINATOR_DB_PASSWORD,
});
const app = createServer(pool);
const body = { senderAccountId: "ada", receiverAccountId: "bola", amount: 5000 };

const post = (key: string | undefined, payload: object) =>
  app.inject({
    method: "POST",
    url: "/transfers",
    headers: key ? { "idempotency-key": key } : {},
    payload,
  });
const count = async (table: string) =>
  (await pool.query(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n;

before(() => createTables(pool));
beforeEach(() => pool.query("TRUNCATE transfers, outbox"));
after(async () => {
  await app.close();
  await pool.end();
});

test("accepting a transfer saves it with one outbox row", async () => {
  const before = Date.now();
  const response = await post(randomUUID(), body);
  assert.equal(response.statusCode, 202);
  const transfer = response.json();
  assert.equal(transfer.status, "accepted");
  assert.equal(transfer.finishedAt, null);
  assert.ok(Date.parse(transfer.receivedAt) >= before && Date.parse(transfer.receivedAt) <= Date.now());
  const { rows } = await pool.query("SELECT payload, published_at FROM outbox");
  assert.deepEqual(rows, [
    { payload: { transferId: transfer.id, senderAccountId: "ada", amount: 5000 }, published_at: null },
  ]);
  const found = await app.inject({ url: `/transfers/${transfer.id}` });
  assert.deepEqual(found.json(), transfer);
});

test("ten simultaneous retries create one transfer", async () => {
  const key = randomUUID();
  const responses = await Promise.all(Array.from({ length: 10 }, () => post(key, body)));
  assert.deepEqual(new Set(responses.map((r) => r.statusCode)), new Set([202]));
  assert.equal(new Set(responses.map((r) => r.json().id)).size, 1);
  assert.equal(await count("transfers"), 1);
  assert.equal(await count("outbox"), 1);
});

test("a key reused for a different transfer is refused", async () => {
  const key = randomUUID();
  await post(key, body);
  assert.equal((await post(key, { ...body, amount: 1 })).statusCode, 422);
  assert.equal(await count("outbox"), 1);
});

test("bad requests are refused and save nothing", async () => {
  const responses = await Promise.all([
    post(undefined, body),
    post("k1", { ...body, amount: 0 }),
    post("k2", { ...body, amount: 1.5 }),
    post("k3", { ...body, amount: "100" }),
    post("k4", { ...body, receiverAccountId: "ada" }),
  ]);
  assert.deepEqual(responses.map((r) => r.statusCode), [400, 400, 400, 400, 400]);
  assert.equal(await count("transfers"), 0);
});

test("the relay marks a row published only after the producer succeeds", async () => {
  await post("first", { ...body, amount: 1 });
  await post("second", { ...body, amount: 2 });
  const sent: number[] = [];
  let kafkaIsDown = false;
  const producer = {
    publish: async (event: DebitRequested) => {
      if (kafkaIsDown) throw new Error("kafka is down");
      sent.push(event.amount);
      kafkaIsDown = true;
    },
    close: async () => {},
  };

  await assert.rejects(publishWaiting(pool, producer), /kafka is down/);
  assert.deepEqual(sent, [1]);
  kafkaIsDown = false;
  assert.equal(await publishWaiting(pool, producer), 1);
  assert.deepEqual(sent, [1, 2]);
  assert.equal(await publishWaiting(pool, producer), 0);
});

const reply = (transferId: string, outcome: "debited" | "insufficient_funds") =>
  applyDebitReply(pool, { transferId, senderAccountId: "ada", outcome });

test("a refused debit fails the transfer, once", async () => {
  const { id } = (await post("refused", body)).json();
  const failed = await reply(id, "insufficient_funds");
  assert.equal(failed?.status, "failed");
  assert.equal(failed?.failureReason, "insufficient_funds");
  assert.ok(failed?.finishedAt);
  assert.equal(await reply(id, "insufficient_funds"), undefined);
  assert.deepEqual(await findTransfer(pool, id), failed);
});

test("a successful debit does not finish the transfer", async () => {
  const { id } = (await post("debited", body)).json();
  assert.equal((await reply(id, "debited"))?.status, "debited");
  assert.equal(await reply(id, "debited"), undefined);
  assert.equal((await findTransfer(pool, id))?.finishedAt, null);
});

test("the coordinator cannot see the bank's balances", async () => {
  await assert.rejects(pool.query("SELECT * FROM ledger.accounts"), /permission denied for schema/);
});
