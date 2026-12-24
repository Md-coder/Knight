import type { DebitReplied } from "./events.ts";
import { NotWrittenYet } from "./not-written-yet.ts";

/**
 * TODO(David), part 4 of 4: receive the debit service's replies from Kafka.
 *
 * What is given:
 *   - brokers: the addresses to connect to
 *   - topic:   debit-replied (already created, 12 partitions)
 *   - handle:  updates the transfer. It is safe to call twice for the same
 *              reply, and it throws if the database fails.
 *
 * What the design asks for: "Kafka" and "Poison messages" in
 * docs/testbed-design.md.
 */
export async function startDebitReplyConsumer(
  brokers: string[],
  handle: (reply: DebitReplied) => Promise<void>,
): Promise<{ close(): Promise<void> }> {
  throw new NotWrittenYet("the debit reply consumer");
}
