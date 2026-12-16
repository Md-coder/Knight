# ADR-014: Investigation becomes eligible when operation termination is observed OR the observation window expires

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

The long-term idea is incremental investigation that starts at the first observed deviation and takes in later evidence. That was deliberately simplified for the MVP: automated investigation waits until the operation finishes or Knight's observation window runs out.

## Decision

Investigation eligibility = observed operation termination **OR** observation-window expiry.

The operator is OR, not AND. An operation that silently fails or never terminates must not block investigation indefinitely.

## Alternatives considered

- Termination AND window expiry: rejected, because a hung operation would never become eligible.
- Incremental investigation from the first deviation: deferred to a future version.

## Consequences

- Eligible does not mean an AI investigation must run. A completed operation with satisfied contracts may need none; a violation or unresolved uncertainty may warrant one.
- Risk raised on 2026-12-12 (not a decision): for event-time contracts, the observation window likely needs to be at least the contract deadline plus the maximum expected telemetry lag.

## Open questions

- What establishes trustworthy operation termination.
- What determines the observation-window duration. It must be at least the contract deadline plus the maximum telemetry lag; the testbed value is to be set in a later session (David, 2026-12-16).
- The policy for automatically starting investigations. Partly settled in ADR-003: investigate only when something is off, and do not reopen when later evidence arrives (for now).
- Grouping related violations, bounding investigation cost, and how manual and AI investigations interact.
