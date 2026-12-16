# ADR-007: Preserve local-first execution and security boundaries

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

Investigating a production system means handling sensitive data. Sending that data outside the organization, or giving an outside service broad access, creates risk.

## Decision

Knight is local-first. It operates inside the monitored organization's security boundary wherever practical, with the investigative capability positioned inside the authorized environment rather than requiring unrestricted external access. The idea discussed is a plugin or component operating inside the organization's wall.

If an external AI model provider is used, information leaves the authorized environment only when necessary and permitted.

## Consequences

- December uses synthetic testbed data only, so sending it to an external AI model is acceptable. Real data needs redaction and permission first (added by David, 2026-12-16).
- This ADR is where data exposure is handled (see ADR-004).
- Possible future requirements (not implemented): data minimization, sensitive-data redaction, secret filtering, explicit access policies, tool-level authorization, auditable data transmission, tenant isolation and local model support.

## Open questions

- Deployment topology.
- Local versus external model execution, and which model provider.
