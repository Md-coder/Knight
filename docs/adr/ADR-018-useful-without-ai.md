# ADR-018: Knight must remain useful when AI is disabled

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

AI investigation was moved into the December MVP because of the pace of AI development and market conditions. That raised the risk of Knight's value depending on AI.

## Decision

Knight must remain useful with AI disabled. AI is an enabler of investigative capability, not the foundation of correctness. Deterministic verification (ADR-015) and manual investigation (ADR-016) must each be useful on their own.

## Consequences

- Turning AI off (ADR-009) leaves verdicts, evidence and manual investigation intact.
- The December demo shows this directly: the same failure is run once with AI off and once with AI on, if AI is integrated by the end of December (David, 2026-12-16).
