# ADR-015: Deterministic verification remains independent of AI investigation

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

Whether a contract held is a question with a reproducible answer given the evidence and assumptions. A language model's interpretation is not reproducible in that way.

## Decision

Deterministic verification evaluates contracts against evidence and produces Satisfied, Violated or Inconclusive. It does not depend on a language model's interpretation. Given the same relevant evidence, contract and evaluation assumptions, it produces the same result.

AI must not manufacture contract verdicts. AI works on top of deterministic results and authorized evidence.

If an AI investigation suspects a verdict is wrong (for example, because of clock skew), it raises a separate flag asking an engineer to look. It never overturns the verdict. Only new evidence going back through the deterministic checks can change a verdict (agreed by David, 2026-12-16). This flag is distinct from, and rarer than, the flag a violation raises from the deterministic checks alone.

## Consequences

- The architecture keeps separate observation from verification, verification from investigation, and deterministic conclusions from AI hypotheses.
- The contract evaluation engine is not yet designed.
