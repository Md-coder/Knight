import type { CreditReplied } from "./events.ts";
import { NotWrittenYet } from "./not-written-yet.ts";
import type { Producer } from "./relay.ts";

/**
 * TODO(David), part 7 of 8: send replies to the coordinator through Kafka.
 *
 * What is given:
 *   - brokers: the addresses to connect to
 *   - topic:   credit-replied (already created, 12 partitions)
 *   - relay.ts calls publish() for each outbox row, oldest first
 *
 * What the design asks for: "Kafka" in docs/testbed-design.md.
 */
export async function createCreditReplyProducer(brokers: string[]): Promise<Producer<CreditReplied>> {
  throw new NotWrittenYet("the credit reply producer");
}
