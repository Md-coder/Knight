# Architecture Decision Records

ADR-001 to ADR-020 come from the decision register approved on 2026-12-12. Each write-up was reviewed and approved by David on 2026-12-16.

| ADR | Title | Status |
| --- | --- | --- |
| [ADR-001](ADR-001-business-outcome-correctness-over-infrastructure-health.md) | Prioritize business outcome correctness over infrastructure health | Approved |
| [ADR-002](ADR-002-engineers-define-behavioural-expectations.md) | Engineers explicitly define behavioural expectations | Approved |
| [ADR-003](ADR-003-verification-operates-continuously.md) | Verification operates continuously | Approved |
| [ADR-004](ADR-004-restricted-read-only-permissions.md) | Knight initially operates with restricted, read-only permissions | Approved |
| [ADR-005](ADR-005-december-verification-uses-telemetry.md) | December verification uses telemetry-based evidence | Approved |
| [ADR-006](ADR-006-no-mandatory-knight-sdk.md) | Do not require a proprietary Knight SDK as an integration prerequisite | Approved |
| [ADR-007](ADR-007-local-first-security-boundaries.md) | Preserve local-first execution and security boundaries | Approved |
| [ADR-008](ADR-008-investigate-and-recommend-not-remediate.md) | Investigate and recommend rather than autonomously remediate | Approved |
| [ADR-009](ADR-009-engineer-control-manual-mode-off-switch.md) | Engineers retain control through manual mode and an off switch | Approved |
| [ADR-010](ADR-010-explicitly-disclose-uncertainty.md) | Explicitly disclose uncertainty | Approved |
| [ADR-011](ADR-011-one-composable-contract-mechanism.md) | Use one composable behavioural contract mechanism for end-to-end and intermediate expectations | Approved |
| [ADR-012](ADR-012-independent-state-verdict-investigation.md) | Keep business operation state, contract verdict/history and investigation lifecycle independent | Approved |
| [ADR-013](ADR-013-late-recovery-does-not-erase-violation.md) | Late recovery does not erase an established historical violation | Approved |
| [ADR-014](ADR-014-investigation-eligibility-termination-or-window-expiry.md) | Investigation becomes eligible when operation termination is observed OR the observation window expires | Approved |
| [ADR-015](ADR-015-deterministic-verification-independent-of-ai.md) | Deterministic verification remains independent of AI investigation | Approved |
| [ADR-016](ADR-016-manual-investigation-first-class.md) | Manual investigation is a first-class capability | Approved |
| [ADR-017](ADR-017-insufficient-evidence-not-business-failure.md) | Insufficient evidence must not automatically be interpreted as business failure | Approved |
| [ADR-018](ADR-018-useful-without-ai.md) | Knight must remain useful when AI is disabled | Approved |
| [ADR-019](ADR-019-ai-distinguishes-facts-from-hypotheses.md) | AI investigations must distinguish verified facts from hypotheses | Approved |
| [ADR-020](ADR-020-confidently-incorrect-ai-fails-acceptance.md) | A confidently incorrect AI investigation fails acceptance testing | Approved |
| [ADR-021](ADR-021-coordinator-record-defines-completion.md) | The coordinator's record defines completion | Approved |
