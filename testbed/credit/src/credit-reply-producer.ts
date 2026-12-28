import type { CreditReplied } from "./events.ts";
import type { Producer } from "./relay.ts";
import {KafkaJS} from "@confluentinc/kafka-javascript";


export async function createCreditReplyProducer(brokers: string[]): Promise<Producer<CreditReplied>> {
  const kafka = new KafkaJS.Kafka({ kafkaJS: { brokers } });
  const producer = kafka.producer({kafkaJS: { acks:-1, idempotent: true}});
  await producer.connect();
  return {
    publish: async (event: CreditReplied) => {
      await producer.send({
        topic: "credit-replied",
        messages: [{ key: event.receiverAccountId, value: JSON.stringify(event) }],
      });
    },
    close: async () => {
      await producer.disconnect();
    },
  };
}
