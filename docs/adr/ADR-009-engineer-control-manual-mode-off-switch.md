# ADR-009: Engineers retain control through manual mode and an off switch

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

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

## Off switch scope (decided by David, 2026-12-16)

- **Off for all of Knight:** the safety stop.
- **Off for AI only:** deterministic verification and manual investigation keep running. This is also how ADR-018 is demonstrated.
- **Off per contract:** deferred to later.
