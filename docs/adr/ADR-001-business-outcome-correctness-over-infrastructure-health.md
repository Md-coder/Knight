# ADR-001: Prioritize business outcome correctness over infrastructure health

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

A single business operation can cross several services, database transactions, background workers, message brokers, external APIs and hardware devices, with retries, callbacks and eventual consistency along the way. Each component can look healthy while the operation as a whole fails. For example, an API accepts a request but the worker never completes it; a payment succeeds externally but the internal wallet is never credited; a message is acknowledged but its intended business effect never happens; an operation succeeds but misses an important deadline.

Infrastructure health metrics may not reveal these failures quickly, or at all.

## Decision

Knight's primary concern is whether the business operation behaved as intended. Infrastructure health, logs, traces and metrics are treated as investigative evidence, not as the thing being judged.

## Consequences

- Knight must reason about explicit business expectations (see ADR-002), not just aggregate logs or present metrics.
- Transport-level success does not count as business success. For example, a broker acknowledgment alone does not establish completion.
- Knight is not a general-purpose infrastructure monitor. That is explicitly out of the December MVP scope.
