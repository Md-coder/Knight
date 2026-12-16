# ADR-020: A confidently incorrect AI investigation fails acceptance testing

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

A plausible explanation is not the same as a correct one. An investigation that is confidently wrong sends engineers in the wrong direction and is worse than one that admits uncertainty.

## Decision

A confidently incorrect investigation is a failed test. Acceptable outcomes are:

1. A confident, correct conclusion supported by evidence.
2. Explicit uncertainty when the evidence does not justify a confident conclusion.

Uncertainty must not become an excuse for avoiding a conclusion when sufficient evidence exists.

For December, the answer key is the failure-injection script's own record of what it broke (for example, "delayed the debit consumer by 40 seconds"). This keeps ground truth outside Knight's evidence path (David, 2026-12-16).

## Consequences

- Evaluation needs reproducible injected failures with known causes and independently established ground truth.
- Risk raised on 2026-12-12 (not a decision): ground truth must sit outside Knight's own evidence path, or the test can only confirm what Knight already saw.
- Proposed evaluation dimensions (not formalized): verdict correctness, evidence accuracy, correlation accuracy, temporal reasoning, root-cause accuracy, hypothesis quality, confidence calibration, unsupported claims, usefulness, and security boundary compliance.

## Open questions

- The scoring system and evaluation methodology.
