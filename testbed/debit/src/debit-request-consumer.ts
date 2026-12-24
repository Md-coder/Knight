import type { DebitRequested } from "./events.ts";
import { NotWrittenYet } from "./not-written-yet.ts";

/**
 * TODO(David), part 2 of 4: receive debit requests from Kafka.
 *
 * What is given:
 *   - brokers: the addresses to connect to
 *   - topic:   debit-requested (already created, 12 partitions)
 *   - handle:  makes the debit and saves the reply. It is safe to call twice
 *              for the same transfer, and it throws if the database fails.
 *
 * What the design asks for: "Kafka" and "Poison messages" in
 * docs/testbed-design.md.
 */
export async function startDebitRequestConsumer(
  brokers: string[],
  handle: (event: DebitRequested) => Promise<void>,
): Promise<{ close(): Promise<void> }> {
  throw new NotWrittenYet("the debit request consumer");
}
