import type { CreditRequested } from "./events.ts";
import type { Producer } from "./relay.ts";
import {KafkaJS} from "@confluentinc/kafka-javascript";


export async function createCreditRequestProducer(brokers: string[]): Promise<Producer<CreditRequested>> {
    const kafka = new KafkaJS.Kafka({ kafkaJS: { brokers } });
    const producer = kafka.producer({kafkaJS: { acks:-1, idempotent: true}});
   await producer.connect();
    return {
      publish: async (event: CreditRequested) => {
        await producer.send({
          topic: "credit-requested",
          messages: [{ key: event.receiverAccountId, value: JSON.stringify(event) }],
        });
      },
      close: async () => {
        await producer.disconnect();
      },
    };
}
