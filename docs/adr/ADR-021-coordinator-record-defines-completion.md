# ADR-021: The coordinator's record defines completion

**Status:** Approved (2026-12-13)

## Context

Knight's first contract says an accepted transfer must complete within 30 seconds. In the payments testbed (coordinator, debit service, credit service), a transfer can look "done" at two different moments: when the receiver is credited, or when the coordinator records the whole transfer as done. Knight has to know exactly which moment counts, because its purpose is not only to say whether a business contract passed, but to tell an engineer when something was a bit off. Time is simply the first and simplest boundary being tested; later contracts may use other boundaries.

## Decision

1. A transfer is *accepted* when the coordinator durably records the transfer attempt, before any money moves. The 30-second clock starts there.
2. A transfer is *completed* when the coordinator records the whole transfer as done. A credit alone does not count.
3. If the coordinator does not record completion within 30 seconds, the verdict is Violated, even if the receiver was credited in time.
4. In that case the investigation, not the verdict, points out that the credit landed in time and the coordinator recorded it late.
5. Time is measured by event time from the coordinator's clock only, never by when Knight receives the evidence.

## Alternatives considered

- Completion at the receiver's credit: rejected, because the business only knows a transfer is done through the coordinator's record.
- Measuring by Knight's receive time: rejected, because Knight's own delays would create false violations.

## Consequences

- Knight measures "the business knew in time", not only "the money moved in time".
- Both ends of the contract use one clock, so clock drift between services cannot change the verdict.
- Drift still affects investigations that compare timestamps across services. That is parked as an open item to investigate.
- A late coordinator record is reported as a real violation, which keeps silent bookkeeping delays visible.
