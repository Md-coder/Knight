import type { CreditRequested } from "./events.ts";
import { NotWrittenYet } from "./not-written-yet.ts";
import type { Producer } from "./relay.ts";

/**
 * TODO(David), part 5 of 8: send credit requests to Kafka.
 *
 * What is given:
 *   - brokers: the addresses to connect to
 *   - topic:   credit-requested (already created, 12 partitions)
 *   - relay.ts calls publish() for each outbox row, oldest first
 *
 * What the design asks for: "Kafka" in docs/testbed-design.md.
 */
export async function createCreditRequestProducer(brokers: string[]): Promise<Producer<CreditRequested>> {
  throw new NotWrittenYet("the credit request producer");
}
