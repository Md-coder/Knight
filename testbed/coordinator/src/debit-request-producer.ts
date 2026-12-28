import type { DebitRequested } from "./events.ts";
import {KafkaJS} from "@confluentinc/kafka-javascript";
import type { Producer } from "./relay.ts";


export async function createDebitRequestProducer(brokers: string[]): Promise<Producer<DebitRequested>> {
  const kafka = new KafkaJS.Kafka({ kafkaJS: { brokers } });
  const producer = kafka.producer({kafkaJS: { acks:-1, idempotent: true}});
 await producer.connect();
  return {
    publish: async (event: DebitRequested) => {
      await producer.send({
        topic: "debit-requested",
        messages: [{ key: event.senderAccountId, value: JSON.stringify(event) }],
      });
    },
    close: async () => {
      await producer.disconnect();
    },
  };
}
