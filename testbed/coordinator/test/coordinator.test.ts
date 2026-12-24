import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import { createPool, createTables } from "../src/db.ts";
import type { DebitRequested } from "../src/events.ts";
import { publishWaiting } from "../src/relay.ts";
import { createServer } from "../src/server.ts";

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
  const { rows } = await pool.query("SELECT topic, payload, published_at FROM outbox");
  assert.deepEqual(rows, [
    {
      topic: "debit-requested",
      payload: {
        action: "debit",
        transferId: transfer.id,
        senderAccountId: "ada",
        amount: 5000,
        deadline: new Date(Date.parse(transfer.receivedAt) + 30_000).toISOString(),
      },
      published_at: null,
    },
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

  await assert.rejects(publishWaiting(pool, "debit-requested", producer), /kafka is down/);
  assert.deepEqual(sent, [1]);
  kafkaIsDown = false;
  assert.equal(await publishWaiting(pool, "debit-requested", producer), 1);
  assert.deepEqual(sent, [1, 2]);
  assert.equal(await publishWaiting(pool, "debit-requested", producer), 0);
});

test("the coordinator cannot see the bank's balances", async () => {
  await assert.rejects(pool.query("SELECT * FROM ledger.accounts"), /permission denied for schema/);
});
