import type { CreditRequested } from "./events.ts";
import { NotWrittenYet } from "./not-written-yet.ts";

/**
 * TODO(David), part 6 of 8: receive credit requests from Kafka.
 *
 * What is given:
 *   - brokers: the addresses to connect to
 *   - topic:   credit-requested (already created, 12 partitions)
 *   - handle:  pays the receiver and saves the reply. It is safe to call twice
 *              for the same transfer, and it throws if the database fails.
 *
 * What the design asks for: "Kafka" and "Poison messages" in
 * docs/testbed-design.md.
 */
export async function startCreditRequestConsumer(
  brokers: string[],
  handle: (event: CreditRequested) => Promise<void>,
): Promise<{ close(): Promise<void> }> {
  throw new NotWrittenYet("the credit request consumer");
}
