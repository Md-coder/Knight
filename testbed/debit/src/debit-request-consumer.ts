import type { DebitRequested } from "./events.ts";
import {KafkaJS} from "@confluentinc/kafka-javascript";
import { setTimeout as sleep } from "node:timers/promises";
import { log } from "./log.ts";



export async function startDebitRequestConsumer(
  brokers: string[],
  handle: (event: DebitRequested) => Promise<void>,
): Promise<{ close(): Promise<void> }> {
  const kafka = new KafkaJS.Kafka({ kafkaJS: { brokers } });
  const consumer = kafka.consumer({
    kafkaJS: { groupId: "debit-service", fromBeginning: true },
  });
  const producer = kafka.producer({kafkaJS: { acks:-1, idempotent: true}});
  await producer.connect();
  await consumer.connect();
  await consumer.subscribe({ topics: ["debit-requested"] });
  await consumer.run({
    eachMessage: async ({ message }) => {
      let counter = 0;
      let error: unknown;
      try{

        if (!message.value) throw new Error("missing message value");
        const event = JSON.parse(message.value.toString()) as DebitRequested;
         const { action, transferId, senderAccountId, amount, deadline } = event;
const validDeadline = action === "refund"
  ? deadline === null
  : typeof deadline === "string" && !Number.isNaN(Date.parse(deadline));

if ((action !== "debit" && action !== "refund") || !validDeadline ||
    typeof transferId !== "string" || typeof senderAccountId !== "string" ||
    !Number.isInteger(amount) || amount <= 0) {
  throw new Error("invalid message value");
}

        while (counter < 3) {
          try {
        await handle(event)
        return;
      }catch (err) {
      error = err;
  counter++;
  log.error({ transferId, counter, err }, "debit failed");
  if (counter < 3) await sleep(1000 * counter);

          }
        }
        if (counter >= 3) {
          log.error({ transferId: event.transferId, counter, err: error }, "Message failed after 3 attempts, sending to DLQ");
          await producer.send({
            topic: "debit-requested-dlq",
            messages: [{ key: message.key, value: message.value,headers: { error: String(error), attempts: String(counter) } }],
          });
        }
      }
      catch (error) {
        log.error({  counter, err: error }, "Error processing message:");
        await producer.send({
          topic: "debit-requested-dlq",
          messages: [{ key: message.key, value: message.value,headers: { error: String(error), attempts: String(counter) }, }],
        });
      }
        }
    });
  return {
    close: async () => {
      await consumer.disconnect();
      await producer.disconnect();
    },
  };
}
