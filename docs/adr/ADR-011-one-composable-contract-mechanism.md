# ADR-011: Use one composable behavioural contract mechanism for end-to-end and intermediate expectations

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

Knight needs both end-to-end expectations (the overall business outcome) and intermediate checkpoint expectations (important events or state transitions along the way). These could be built as two separate verification systems or as one.

## Decision

End-to-end and intermediate expectations use one composable behavioural contract mechanism, not two fundamentally unrelated verification systems.

### Two labels per contract (added by David, 2026-12-16)

Every contract has two labels: where it sits (end-to-end or an intermediate step) and what kind it is (business outcome or promise, see ADR-002). In the payments testbed:

| | Outcome | Promise |
| --- | --- | --- |
| **End-to-end** | Money moved from sender to receiver | Coordinator records completion within 30 seconds |
| **Intermediate step** | The debit actually happened | The debit happened within 10 seconds |

A broken promise at a step is a lesser warning. A broken end-to-end outcome is the real alarm.

## Alternatives considered

- Two separate systems for end-to-end and intermediate checks: rejected.

## Consequences

- An end-to-end contract describes the expected overall outcome; intermediate contracts describe checkpoints along the path.
- Intermediate checkpoints give more precise evidence when an end-to-end contract is violated.
- An end-to-end contract can be Satisfied while an intermediate one is Violated. For example, a first attempt fails and a retry completes the operation in time.

## Open questions

- A short guide with examples, so engineers do not mislabel contracts.
- The exact severity levels for each label combination.
- How contracts compose is not designed. This depends on the unresolved contract representation (see ADR-002).
