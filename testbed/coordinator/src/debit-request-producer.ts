import type { DebitRequested } from "./events.ts";
import { NotWrittenYet } from "./not-written-yet.ts";
import type { Producer } from "./relay.ts";

/**
 * TODO(David), part 1 of 4: send debit requests to Kafka.
 *
 * What is given:
 *   - brokers: the addresses to connect to
 *   - topic:   debit-requested (already created, 12 partitions)
 *   - relay.ts calls publish() for each outbox row, oldest first
 *
 * What the design asks for: "Kafka" in docs/testbed-design.md.
 */
export async function createDebitRequestProducer(brokers: string[]): Promise<Producer<DebitRequested>> {
  throw new NotWrittenYet("the debit request producer");
}
