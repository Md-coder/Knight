# ADR-011: Use one composable behavioural contract mechanism for end-to-end and intermediate expectations

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

Knight needs both end-to-end expectations (the overall business outcome) and intermediate checkpoint expectations (important events or state transitions along the way). These could be built as two separate verification systems or as one.

## Decision

End-to-end and intermediate expectations use one composable behavioural contract mechanism, not two fundamentally unrelated verification systems.

## Alternatives considered

- Two separate systems for end-to-end and intermediate checks: rejected.

## Consequences

- An end-to-end contract describes the expected overall outcome; intermediate contracts describe checkpoints along the path.
- Intermediate checkpoints give more precise evidence when an end-to-end contract is violated.
- An end-to-end contract can be Satisfied while an intermediate one is Violated. For example, a first attempt fails and a retry completes the operation in time.

## Open questions

- How contracts compose is not designed. This depends on the unresolved contract representation (see ADR-002).
