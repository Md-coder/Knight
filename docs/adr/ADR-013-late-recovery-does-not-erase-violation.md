# ADR-013: Late recovery does not erase an established historical violation

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

An operation can miss its deadline and then succeed. If the later success overwrote the earlier verdict, the violation would disappear from the record.

## Decision

Late recovery does not erase a previously established contract violation. The operation's state can become Completed while the historical violation is kept (see ADR-012).

New evidence may still change Knight's understanding of whether a violation was correctly established. Knight distinguishes:

- A genuine historical violation followed by recovery.
- An earlier Inconclusive assessment resolved by later evidence.
- An incorrect earlier assessment corrected by better evidence.

## Consequences

- Verdicts need a history, not just a current value.
- Recovery does not by itself establish the original cause of a failure.

## Open questions

- How late evidence is handled and when verdicts can be revised. For now, investigations are not reopened when later evidence arrives (ADR-003).
