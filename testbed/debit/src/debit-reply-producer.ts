import type { DebitReplied } from "./events.ts";
import type { Producer } from "./relay.ts";
import {KafkaJS} from "@confluentinc/kafka-javascript";


export async function createDebitReplyProducer(brokers: string[]): Promise<Producer<DebitReplied>> {
 const kafka = new KafkaJS.Kafka({ kafkaJS: { brokers } });
 const producer = kafka.producer({kafkaJS: { acks:-1, idempotent: true}});
 await producer.connect();
 return {
  publish: async (event:DebitReplied)=>{
    await producer.send({
      topic: 'debit-replied',
      messages:[{key:event.senderAccountId,value:JSON.stringify(event)}]
    })
  },
  close:async()=>{
    await producer.disconnect();
  }
 }
}
