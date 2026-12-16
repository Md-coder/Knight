# ADR-018: Knight must remain useful when AI is disabled

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

AI investigation was moved into the December MVP because of the pace of AI development and market conditions. That raised the risk of Knight's value depending on AI.

## Decision

Knight must remain useful with AI disabled. AI is an enabler of investigative capability, not the foundation of correctness. Deterministic verification (ADR-015) and manual investigation (ADR-016) must each be useful on their own.

## Consequences

- Turning AI off (ADR-009) leaves verdicts, evidence and manual investigation intact.
