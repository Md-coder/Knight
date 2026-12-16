# ADR-006: Do not require a proprietary Knight SDK as an integration prerequisite

**Status:** Approved (decision register, 2026-12-12). This write-up is a draft awaiting David's review.

## Context

Requiring every monitored application to integrate a Knight-specific SDK would raise the cost of adoption and tie Knight's usefulness to code changes in every service.

## Decision

Knight does not require a proprietary SDK to integrate. It uses existing telemetry wherever that gives enough evidence.

Testbed rule (added by David, 2026-12-16): the testbed's logging is written the way an ordinary team would write it, before and independently of Knight's contracts. Contracts are then written against that logging, not the other way round. This guards against testbed telemetry being tailored to Knight.

## Alternatives considered

- A mandatory Knight SDK: rejected as a prerequisite. Building one is out of MVP scope.

## Consequences

- An existing system may lack the observations needed to verify a given contract. Knight must identify such evidence gaps rather than pretend verification is possible.
- Engineers may still improve their own instrumentation. This decision does not forbid that.
- Risk raised on 2026-12-12 (not a decision): because the testbed is built for Knight, its telemetry could end up unconsciously tailored to Knight, which would weaken this decision in practice.
