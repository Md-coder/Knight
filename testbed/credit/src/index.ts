import { createServer } from "node:http";
import { createCreditReplyProducer } from "./credit-reply-producer.ts";
import { startCreditRequestConsumer } from "./credit-request-consumer.ts";
import { applyCredit } from "./credits.ts";
import { createPool, createTables } from "./db.ts";
import type { CreditRequested } from "./events.ts";
import { log } from "./log.ts";
import { startIfWritten } from "./not-written-yet.ts";
import { startRelay } from "./relay.ts";

const pool = createPool();
await createTables(pool);

const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092").split(",");
const producer = await startIfWritten(() => createCreditReplyProducer(brokers));
const stopRelay = producer && startRelay(pool, producer);
const consumer = await startIfWritten(() => startCreditRequestConsumer(brokers, handleCreditRequest));

const server = createServer((request, response) => {
  const found = request.url === "/health";
  response.writeHead(found ? 200 : 404, { "content-type": "application/json" });
  response.end(JSON.stringify({ ok: found }));
});
const port = Number(process.env.PORT ?? 3002);
server.listen(port, () => log.info(`listening on port ${port}`));

async function handleCreditRequest(event: CreditRequested): Promise<void> {
  const { transferId, amount } = event;
  const { outcome, repeated } = await applyCredit(pool, event);
  if (repeated) log.warn({ transferId, outcome }, "duplicate credit request, repeating the reply");
  else if (outcome === "credited") log.info({ transferId, amount }, "account credited");
  else log.info({ transferId, reason: outcome }, "credit refused");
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
