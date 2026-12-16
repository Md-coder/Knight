# ADR-012: Keep business operation state, contract verdict/history and investigation lifecycle independent

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

Three things change over the life of an operation: what the business operation itself is doing, whether a contract about it held, and how far an investigation into it has got. Merging them leads to contradictions. For example, a job that completes successfully after 45 seconds is "completed" and has also violated a 30-second contract. Both are true.

## Decision

Knight keeps three concerns independent:

1. **Business operation state:** the observed lifecycle of the monitored operation (illustrative: Accepted, Processing, Completed, Failed).
2. **Contract verdict and history:** whether an expectation was Satisfied, Violated or Inconclusive, and how that changed over time.
3. **Investigation lifecycle:** the progress of an investigation (illustrative: Not eligible, Eligible, Pending, Investigating, Reported, Awaiting engineer input).

## Consequences

- An operation can be Completed while its contract is Violated.
- An investigation can remain unresolved after the operation completes.
- A per-operation summary (for example, "worst verdict wins") is only a view on screen, not a fourth thing Knight tracks (agreed by David, 2026-12-16).
- The example state lists above are illustrations, not approved state machines. Different business operations may have different lifecycles.

## Open questions

- The formal state machine for each concern, including pending states and verdict finality.
