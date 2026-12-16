# ADR-005: December verification uses telemetry-based evidence

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

Knight needs evidence to evaluate contracts. Evidence can come from telemetry (what the system says about itself) or from authoritative sources (the database, a ledger, a payment provider). A log saying a transaction committed is a claim about the transaction, not an independent check of the database.

## Decision

For the December MVP, Knight uses telemetry-based evidence only. Possible sources:

- Application logs and structured events.
- Distributed traces and metrics.
- Worker execution logs and message-processing observations.
- Existing infrastructure telemetry.

## Consequences

- Evidence must not be confused with authoritative truth. Knight's verdicts are bounded by what the telemetry claims.
- Evidence trust assumptions must be made explicit. Earlier exercises assumed trustworthy timestamps and commit claims; those were simplifications, not guarantees.
- Agreed by David (2026-12-16): Knight does not read the coordinator's completion record directly, only telemetry saying it was written. So for December, ADR-021's "coordinator's record" means the coordinator's *reported* record. If the record is written but the telemetry is lost, the verdict is Inconclusive (ADR-017), not Violated.
- Restricted, read-only access to authoritative data (database records, ledgers, payment-provider records, hardware state) is a possible future extension. The architecture should not needlessly block it.

## Open questions

- The initial ingestion mechanism is not decided.
- Raised by David (2026-12-16), open for improvement: telemetry alone may not be enough evidence to establish whether something is right or wrong. After the first or second testbed, explore what other evidence sources Knight should use, based on what was learned.
