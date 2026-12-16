# ADR-004: Knight initially operates with restricted, read-only permissions

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

Knight looks into production systems. An investigation tool with write access, especially one with AI in it, would be an unrestricted agent inside production infrastructure. That is a security risk Knight must not introduce.

## Decision

Knight initially operates with read-only permissions. It may observe and investigate authorized data. It must not autonomously change monitored business state. In particular it must not:

- Update or delete production records.
- Restart services.
- Retry business operations or reprocess messages.
- Execute remediation commands.
- Change application configuration.

Knight may recommend actions to authorized engineers (see ADR-008).

Knight accesses only explicitly authorized information and does not assume all organizational data is available or appropriate to inspect.

## Consequences

- Every fix stays in an engineer's hands.
- Knight's conclusions must state its visibility limits, because it may not see everything relevant.
- Unrestricted database or production access is out of MVP scope.
- Read-only protects the monitored system, not the data Knight reads. Data exposure (for example, secrets or personal data in logs reaching an external AI model) is handled in ADR-007.
