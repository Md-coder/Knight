import { createPool, createTables } from "./db.ts";
import { startDebitReplyConsumer } from "./debit-reply-consumer.ts";
import { createDebitRequestProducer } from "./debit-request-producer.ts";
import type { DebitReplied } from "./events.ts";
import { log } from "./log.ts";
import { startIfWritten } from "./not-written-yet.ts";
import { startRelay } from "./relay.ts";
import { createServer } from "./server.ts";
import { applyDebitReply } from "./transfers.ts";

const pool = createPool();
await createTables(pool);

const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092").split(",");
const producer = await startIfWritten(() => createDebitRequestProducer(brokers));
const stopRelay = producer && startRelay(pool, producer);
const consumer = await startIfWritten(() => startDebitReplyConsumer(brokers, handleDebitReply));

const app = createServer(pool);
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3000) });

async function handleDebitReply(reply: DebitReplied): Promise<void> {
  const { transferId } = reply;
  const transfer = await applyDebitReply(pool, reply);
  if (!transfer) log.warn({ transferId }, "debit reply ignored");
  else if (transfer.status === "failed") log.info({ transferId, reason: transfer.failureReason }, "transfer failed");
  else log.info({ transferId }, "sender debited");
}

async function shutDown() {
  await app.close();
  await consumer?.close();
  await stopRelay?.();
  await producer?.close();
  await pool.end();
}
process.once("SIGTERM", shutDown);
process.once("SIGINT", shutDown);
