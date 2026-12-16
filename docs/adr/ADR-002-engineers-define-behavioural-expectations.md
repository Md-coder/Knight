# ADR-002: Engineers explicitly define behavioural expectations

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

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

### Outcomes and promises (added 2026-12-16)

Engineers write two kinds of expectation:

- **Business outcomes:** the result the business needs. For example, the money moved from sender to receiver.
- **Promises:** commitments about how the operation gets there. For example, the coordinator records completion within 30 seconds.

A broken business outcome usually means a promise was broken. A broken promise does not necessarily mean the business outcome was broken (ADR-021 is such a case: the credit landed on time, but the coordinator recorded completion late).

Knight checks both at every step of the operation where they apply. If anything breaks along the way, an investigation is carried out.

## Alternatives considered

- Automatic contract discovery or unsupervised anomaly discovery as the primary product: out of MVP scope.

## Consequences

- Verdicts are only as good as the contracts engineers write. Knight evaluates the contract, not the engineer's intent behind it.
- Outcomes and promises are both contracts, so they share the one contract mechanism (ADR-011). The outcome/promise split is separate from ADR-011's end-to-end/intermediate split; every contract carries both labels (see ADR-011).
- "If anything breaks, investigate" sets the policy for when investigation is wanted. ADR-014 still governs when it becomes eligible.
- Knight needs a way to represent contracts. That is not decided (see Open questions).

## Open questions

- Contract representation, definition language, storage and versioning.
- Event matching and correlation semantics, composition and temporal operators.
- Multiple simultaneous contract instances, changing business requirements, and evaluation under incomplete or contradictory evidence.
- No DSL, configuration format or temporal logic framework is to be chosen before the requirements are evaluated.
