# ADR-017: Insufficient evidence must not automatically be interpreted as business failure

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

When the expected completion evidence is missing, the operation may have failed, but it may also still be running, have completed with its telemetry lost or delayed, been wrongly correlated, be outside Knight's access, or the system may never emit that observation.

## Decision

Knight does not treat the absence of evidence as proof of business failure. If the evidence cannot tell these possibilities apart, the verdict is Inconclusive.

The passage of time alone does not prove failure when observations may be incomplete.

For December (David, 2026-12-16): Knight trusts a log that looks clean as it stands. So a completion seen only at 45 seconds is Violated. The verdict is Inconclusive, with the reason "missing log", only when Knight can see a gap, for example an expected step with no log line or skipped sequence numbers. This trust assumption is stated explicitly and applies to the December testbed.

## Consequences

- Example: an observation window expires with no completion evidence and Knight cannot establish observation completeness. The verdict is Inconclusive, not Violated.
- If the evidence model does establish completeness and reliable absence, a missing expected event may support a violation.
- Risk raised on 2026-12-12 (not a decision): without some notion of completeness, even the "late completion" scenario cannot safely be called Violated, since an earlier completion might have gone unobserved. For December this is handled by the trust assumption above.

## Open questions

- The exact conditions under which missing evidence supports a violation.
