import type { CreditReplied } from "./events.ts";
import {KafkaJS} from "@confluentinc/kafka-javascript";
import { log } from "./log.ts";
import { setTimeout as sleep } from "node:timers/promises";

type outcomeType =  "unknown_account" | "credited";

const outcomeTypes: readonly outcomeType[] = [
   "unknown_account" , "credited"
];

export async function startCreditReplyConsumer(
  brokers: string[],
  handle: (reply: CreditReplied) => Promise<void>,
): Promise<{ close(): Promise<void> }> {
    const kafka = new KafkaJS.Kafka({ kafkaJS: { brokers } });
  const consumer = kafka.consumer({
    kafkaJS: { groupId: "coordinator-credit-replies", fromBeginning: true },
  });
  const producer = kafka.producer({kafkaJS: { acks:-1, idempotent: true}});
  await producer.connect();
  await consumer.connect();
  await consumer.subscribe({ topics:['credit-replied']});
  // handle each message in order, retrying up to 3 times, then send to DLQ if still failing
  await consumer.run({
    eachMessage: async ({ message }) => {
      let counter = 0;
      let error: unknown;
      try {
        if (!message.value) throw new Error("missing message value");
        const reply = JSON.parse(message.value.toString()) as CreditReplied;
        const {transferId, receiverAccountId, outcome} = reply;
        if(typeof transferId !== "string" || typeof receiverAccountId !== "string" || typeof outcome !== "string"  || !outcomeTypes.includes(outcome as outcomeType)) {
          throw new Error("invalid message value");
        }
        while (counter < 3) {
          try {
            await handle(reply);
            return;
          } catch (err) {
            error = err;
            counter++;
            log.error({ transferId, counter, err }, "credit reply failed");
            if (counter < 3) await sleep(1000 * counter);
          }
        }
        if (counter >= 3) {
          log.error({ transferId: reply.transferId, counter, err: error }, "Credit reply failed after 3 attempts, sending to DLQ");
          await producer.send({
            topic: "credit-replied-dlq",
            messages: [{ key: message.key, value: message.value, headers: { error: String(error), attempts: String(counter) } }],
          });
        }
      } catch (error) {
        log.error({ counter, err: error }, "Error processing credit reply:");
        await producer.send({
          topic: "credit-replied-dlq",
          messages: [{ key: message.key, value: message.value, headers: { error: String(error), attempts: String(counter) } }],
        });
      }
    },
  })
  return {
    close: async () => {
      await consumer.disconnect();
      await producer.disconnect();
    }
  };
}
