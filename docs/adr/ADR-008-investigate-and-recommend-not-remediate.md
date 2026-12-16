# ADR-008: Investigate and recommend rather than autonomously remediate

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

Once Knight finds a deviation, it could try to fix it itself. Autonomous remediation in production would make Knight an agent that changes business state, which conflicts with ADR-004.

## Decision

Knight investigates and recommends. It does not autonomously remediate. It may propose next investigative steps and potential solutions to authorized engineers, who decide and act.

## Alternatives considered

- Autonomous production remediation: out of scope.
- Arbitrary autonomous agent execution: out of scope.

## Consequences

- Knight's output is a report for an engineer, not an action on the system.
- Proposed solutions should appear only where the evidence adequately supports them (see ADR-019).
