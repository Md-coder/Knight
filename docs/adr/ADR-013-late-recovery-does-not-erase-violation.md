# ADR-013: Late recovery does not erase an established historical violation

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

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
- When a verdict is corrected, the old verdict stays in the history; it is not overwritten (David, 2026-12-16).
- Recovery does not by itself establish the original cause of a failure.

## Open questions

- How late evidence is handled and when verdicts can be revised. For now, investigations are not reopened when later evidence arrives (ADR-003).
