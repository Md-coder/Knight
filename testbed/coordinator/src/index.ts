import { startChecks } from "./checks.ts";
import { startCreditReplyConsumer } from "./credit-reply-consumer.ts";
import { createCreditRequestProducer } from "./credit-request-producer.ts";
import { createPool, createTables } from "./db.ts";
import { startDebitReplyConsumer } from "./debit-reply-consumer.ts";
import { createDebitRequestProducer } from "./debit-request-producer.ts";
import { log } from "./log.ts";
import { startIfWritten } from "./not-written-yet.ts";
import { startRelay } from "./relay.ts";
import { applyCreditReply, applyDebitReply } from "./replies.ts";
import { createServer } from "./server.ts";
import type { Transfer } from "./transfers.ts";

const pool = createPool();
await createTables(pool);
const brokers = (process.env.KAFKA_BROKERS ?? "localhost:9092").split(",");

// Messages out: from the outbox to Kafka.
const debitProducer = await startIfWritten(() => createDebitRequestProducer(brokers));
const creditProducer = await startIfWritten(() => createCreditRequestProducer(brokers));
const stopDebitRelay = debitProducer && startRelay(pool, "debit-requested", debitProducer);
const stopCreditRelay = creditProducer && startRelay(pool, "credit-requested", creditProducer);

// Replies in: from Kafka to the transfer records.
const debitConsumer = await startIfWritten(() =>
  startDebitReplyConsumer(brokers, async (reply) => {
    logReply("debit", reply, await applyDebitReply(pool, reply));
  }),
);
const creditConsumer = await startIfWritten(() =>
  startCreditReplyConsumer(brokers, async (reply) => {
    logReply("credit", reply, await applyCreditReply(pool, reply));
  }),
);

const stopChecks = startChecks(pool);

const app = createServer(pool);
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3000) });

function logReply(
  service: string,
  { transferId, outcome }: { transferId: string; outcome: string },
  transfer: Transfer | undefined,
): void {
  if (!transfer) log.warn({ transferId, outcome }, `${service} reply ignored`);
  else if (transfer.status === "debited") log.info({ transferId }, "sender debited, crediting receiver");
  else if (transfer.status === "done") log.info({ transferId }, "transfer done");
  else if (transfer.status === "failed") log.info({ transferId, reason: transfer.failureReason }, "transfer failed");
  else log.warn({ transferId, reason: transfer.failureReason }, "refunding sender");
}

async function shutDown() {
  await app.close();
  await stopChecks();
  await debitConsumer?.close();
  await creditConsumer?.close();
  await stopDebitRelay?.();
  await stopCreditRelay?.();
  await debitProducer?.close();
  await creditProducer?.close();
  await pool.end();
}
process.once("SIGTERM", shutDown);
process.once("SIGINT", shutDown);
