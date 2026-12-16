# ADR-002: Engineers explicitly define behavioural expectations

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

To say whether a system behaved correctly, Knight needs to know what "correct" means for a given business operation. Knight could try to discover that on its own, or engineers could state it.

## Decision

For the MVP, engineers explicitly define behavioural contracts. Knight is not responsible for independently discovering what correct business behaviour is.

Example expectations:

- An accepted job must complete successfully within 30 seconds.
- A successful external payment must result in a corresponding internal wallet credit.
- An accepted hardware command must eventually produce an expected device response.
- A business operation must pass through a required intermediate checkpoint.
- A transaction must not produce duplicate business effects.

## Alternatives considered

- Automatic contract discovery or unsupervised anomaly discovery as the primary product: out of MVP scope.

## Consequences

- Verdicts are only as good as the contracts engineers write. Knight evaluates the contract, not the engineer's intent behind it.
- Knight needs a way to represent contracts. That is not decided (see Open questions).

## Open questions

- Contract representation, definition language, storage and versioning.
- Event matching and correlation semantics, composition and temporal operators.
- Multiple simultaneous contract instances, changing business requirements, and evaluation under incomplete or contradictory evidence.
- No DSL, configuration format or temporal logic framework is to be chosen before the requirements are evaluated.
