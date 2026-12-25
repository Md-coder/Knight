import type { CreditReplied } from "./events.ts";
import { NotWrittenYet } from "./not-written-yet.ts";

/**
 * TODO(David), part 8 of 8: receive the credit service's replies from Kafka.
 *
 * What is given:
 *   - brokers: the addresses to connect to
 *   - topic:   credit-replied (already created, 12 partitions)
 *   - handle:  updates the transfer. It is safe to call twice for the same
 *              reply, and it throws if the database fails.
 *
 * What the design asks for: "Kafka" and "Poison messages" in
 * docs/testbed-design.md.
 */
export async function startCreditReplyConsumer(
  brokers: string[],
  handle: (reply: CreditReplied) => Promise<void>,
): Promise<{ close(): Promise<void> }> {
  throw new NotWrittenYet("the credit reply consumer");
}
