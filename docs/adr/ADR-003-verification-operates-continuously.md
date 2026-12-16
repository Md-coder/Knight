# ADR-003: Verification operates continuously

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

Knight's question is whether the running system is behaving according to its contracts. Checking only on demand or after the fact would miss when deviations happen.

## Decision

Knight continuously evaluates monitored behaviour against its contracts.

Clarified by David (2026-12-16): Knight keeps checking while the operation runs. An investigation happens only when something is off. For now, if later checks bring more evidence after an investigation, Knight does not start another investigation.

Continuous verification does not mean continuous AI investigation. Verification and investigation are separate activities: Knight may keep evaluating contracts while deferring investigation until a trigger occurs (see ADR-014 and ADR-015).

## Consequences

- An operation can be under observation before Knight can reach a conclusive verdict, so a pending or "under observation" state is needed. Its exact form is part of the undesigned verdict state machine.
- Knight has to separate when a business event happened from when Knight received or evaluated evidence of it (event time, telemetry generation time, ingestion time, evaluation time).
- Contract deadline, verification observation window and the monitored system's own business timeout are different things and must not be conflated.

## Open questions

- Verification scheduling (re-check on each new piece of evidence and at deadlines, or on a fixed timer) and the verdict state machine, including verdict finality.
- Clock synchronization, timestamp reliability and telemetry delay. ADR-021 settles this for the first contract by using the coordinator's clock only; the general case is still open.
