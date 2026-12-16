# ADR-010: Explicitly disclose uncertainty

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

Knight works from partial evidence. It cannot guarantee full knowledge of a distributed system's actual state. Its conclusions are bounded by available evidence, evidence reliability, observation completeness, temporal assumptions, access permissions and the contracts themselves.

## Decision

Knight must not claim more knowledge than it has. When evidence does not support a conclusion, Knight says so explicitly.

## Consequences

- The verdict set includes Inconclusive alongside Satisfied and Violated (see ADR-017).
- Reports must say what is known, what is unknown, why the evidence is insufficient, what additional evidence would help, and whether engineer input is needed.
- Uncertainty is not an excuse to avoid a conclusion when sufficient evidence exists (see ADR-020).
