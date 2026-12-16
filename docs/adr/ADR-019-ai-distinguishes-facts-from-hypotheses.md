# ADR-019: AI investigations must distinguish verified facts from hypotheses

**Status:** Approved (decision register, 2026-12-12). Write-up approved by David (2026-12-16).

## Context

An AI explanation can sound authoritative whether or not it is supported. Engineers need to see which parts are established and which are guesses.

## Decision

AI investigation output clearly distinguishes:

- Direct observations.
- Deterministically established conclusions.
- Inferences.
- Hypotheses.
- Unsupported possibilities.

Example:

- Observation: the worker received the job 40 seconds after acceptance.
- Established conclusion: the worker receipt occurred after the 30-second deadline.
- Hypothesis: queue backlog contributed to the delay.
- Alternative explanation: the worker was unavailable, or telemetry timestamps were unreliable.

The AI must not present queue backlog as an established cause without sufficient evidence.

For December (David, 2026-12-16): every AI statement is tagged with its label. Where it is easy, a claim also points to the log lines behind it (a reference, not a copy). Pointing is preferred, not required.

## Consequences

- A useful investigation report contains: affected operation, relevant contract, deterministic verdict, supporting evidence, execution history, established facts, suspected causes, alternative explanations, missing evidence, a confidence or uncertainty assessment, recommended next steps, and potential solutions where adequately supported.

## Open questions

- Structured output format and confidence representation are not decided.
