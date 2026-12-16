# ADR-008: Investigate and recommend rather than autonomously remediate

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

Once Knight finds a deviation, it could try to fix it itself. Autonomous remediation in production would make Knight an agent that changes business state, which conflicts with ADR-004.

## Decision

Knight investigates and recommends. It does not autonomously remediate. It may propose next investigative steps and potential solutions to authorized engineers, who decide and act.

Every recommended action states its risks and the assumptions it depends on (added by David, 2026-12-16). For example: "retry the transfer" is safe only if the first debit did not happen, so the recommendation says what to check first.

## Alternatives considered

- Autonomous production remediation: out of scope.
- Arbitrary autonomous agent execution: out of scope.

## Consequences

- Knight's output is a report for an engineer, not an action on the system.
- Proposed solutions should appear only where the evidence adequately supports them (see ADR-019).
