# ADR-015: Deterministic verification remains independent of AI investigation

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

Whether a contract held is a question with a reproducible answer given the evidence and assumptions. A language model's interpretation is not reproducible in that way.

## Decision

Deterministic verification evaluates contracts against evidence and produces Satisfied, Violated or Inconclusive. It does not depend on a language model's interpretation. Given the same relevant evidence, contract and evaluation assumptions, it produces the same result.

AI must not manufacture contract verdicts. AI works on top of deterministic results and authorized evidence.

## Consequences

- The architecture keeps separate observation from verification, verification from investigation, and deterministic conclusions from AI hypotheses.
- The contract evaluation engine is not yet designed.
