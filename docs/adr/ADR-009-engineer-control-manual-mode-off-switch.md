# ADR-009: Engineers retain control through manual mode and an off switch

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

Engineers have to trust Knight before they will run it near production. They need to be able to stop it and to work without its automated parts.

## Decision

Knight provides:

- An off switch.
- Manual investigation capability (see ADR-016).
- Engineer oversight.
- Explicit uncertainty reporting (see ADR-010).
- A way to ask the engineer for direction when needed.

## Consequences

- Knight's automated parts, AI investigation in particular, must be optional and stoppable without losing the rest of Knight (see ADR-018).

## Open questions

- What the off switch turns off exactly (all of Knight, AI only, or per contract) is not specified in the register.
