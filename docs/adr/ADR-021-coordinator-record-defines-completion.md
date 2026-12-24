# ADR-021: The coordinator's record defines completion

**Status:** Approved (2026-12-13). Amended 2026-12-24: David widened the promise from "completes" to "is marked done or failed". Wording of the amendment awaits his review.

## Context

Knight's first contract says every transfer the coordinator receives is marked done or failed within 30 seconds of arriving. (Until 2026-12-24 it read: an accepted transfer must complete within 30 seconds.) In the payments testbed (coordinator, debit service, credit service), a transfer can look "done" at two different moments: when the receiver is credited, or when the coordinator records the whole transfer as done. Knight has to know exactly which moment counts, because its purpose is not only to say whether a business contract passed, but to tell an engineer when something was a bit off. Time is simply the first and simplest boundary being tested; later contracts may use other boundaries.

## Decision

1. The 30-second clock starts when the coordinator *receives* the transfer request. The coordinator saves that time durably with the transfer, before any money moves.
2. A transfer is *done* when the coordinator records the whole transfer as done, after both the debit and the credit have succeeded. A credit alone does not count.
3. A transfer is *failed* when the coordinator records it as failed. If the sender was debited, that happens only after the sender has been refunded.
4. Either answer within 30 seconds keeps the promise. A clean failure, such as insufficient funds, counts.
5. If the coordinator records neither within 30 seconds, the verdict is Violated, even if the receiver was credited in time.
6. In that case the investigation, not the verdict, points out that the credit landed in time and the coordinator recorded it late.
7. Time is measured by event time from the coordinator's clock only, never by when Knight receives the evidence.

## Alternatives considered

- Completion at the receiver's credit: rejected, because the business only knows a transfer is done through the coordinator's record.
- Only success counts as keeping the promise: rejected on 2026-12-24, because an honest, timely "insufficient funds" is a final answer to the customer.
- Marking a transfer failed before the refund: rejected on 2026-12-24, because Knight would call the promise kept while the sender's money is missing.
- Measuring by Knight's receive time: rejected, because Knight's own delays would create false violations.

## Consequences

- Knight measures "the business knew in time", not only "the money moved in time".
- Both ends of the contract use one clock, so clock drift between services cannot change the verdict.
- Drift still affects investigations that compare timestamps across services. That is parked as an open item to investigate.
- A late coordinator record is reported as a real violation, which keeps silent bookkeeping delays visible.
- A refund that takes a transfer past 30 seconds breaks the promise.
- A request that is lost before the coordinator saves it is invisible to this contract.
