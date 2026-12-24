import { createServer } from "node:http";
import { createPool, createTables } from "./db.ts";
import { createDebitReplyProducer } from "./debit-reply-producer.ts";
import { startDebitRequestConsumer } from "./debit-request-consumer.ts";
import { applyDebit, applyRefund } from "./debits.ts";
import type { DebitRequested } from "./events.ts";
import { log } from "./log.ts";
import { startIfWritten } from "./not-written-yet.ts";
import { startRelay } from "./relay.ts";

const pool = createPool();
await createTables(pool);

const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092").split(",");
const producer = await startIfWritten(() => createDebitReplyProducer(brokers));
const stopRelay = producer && startRelay(pool, producer);
const consumer = await startIfWritten(() => startDebitRequestConsumer(brokers, handleDebitRequest));

const server = createServer((request, response) => {
  const found = request.url === "/health";
  response.writeHead(found ? 200 : 404, { "content-type": "application/json" });
  response.end(JSON.stringify({ ok: found }));
});
const port = Number(process.env.PORT ?? 3001);
server.listen(port, () => log.info(`listening on port ${port}`));

async function handleDebitRequest(event: DebitRequested): Promise<void> {
  const { action, transferId, amount } = event;
  const { outcome, repeated } =
    action === "refund" ? await applyRefund(pool, event) : await applyDebit(pool, event);
  if (repeated) log.warn({ transferId, outcome }, `duplicate ${action} request, repeating the reply`);
  else if (outcome === "debited") log.info({ transferId, amount }, "account debited");
  else if (outcome === "refunded") log.info({ transferId, amount }, "account refunded");
  else log.info({ transferId, reason: outcome }, "debit refused");
}

async function shutDown() {
  server.close();
  await consumer?.close();
  await stopRelay?.();
  await producer?.close();
  await pool.end();
}
process.once("SIGTERM", shutDown);
process.once("SIGINT", shutDown);
