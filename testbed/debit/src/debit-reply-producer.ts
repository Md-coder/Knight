import type { DebitReplied } from "./events.ts";
import { NotWrittenYet } from "./not-written-yet.ts";
import type { Producer } from "./relay.ts";

/**
 * TODO(David), part 3 of 4: send replies to the coordinator through Kafka.
 *
 * What is given:
 *   - brokers: the addresses to connect to
 *   - topic:   debit-replied (already created, 12 partitions)
 *   - relay.ts calls publish() for each outbox row, oldest first
 *
 * What the design asks for: "Kafka" in docs/testbed-design.md.
 */
export async function createDebitReplyProducer(brokers: string[]): Promise<Producer<DebitReplied>> {
  throw new NotWrittenYet("the debit reply producer");
}
