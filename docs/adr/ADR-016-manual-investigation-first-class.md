# ADR-016: Manual investigation is a first-class capability

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

AI investigation can be wrong, unavailable, switched off or not permitted. Engineers still need to find out why a contract was violated.

## Decision

Engineers can investigate deviations independently of AI. Knight exposes relevant evidence, operation history, contract verdicts and investigative context in a form that supports human reasoning.

Manual investigation is a first-class capability, not a fallback added after AI.

## Consequences

- Manual investigation is part of the December MVP and of the success target.
- Manual investigations also serve as a comparison point when evaluating AI investigations.

## Open questions

- The user interface beyond December. For December the manual view is a command-line text report, with no UI (David, 2026-12-16).
