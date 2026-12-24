# Knight

Knight verifies that distributed systems keep their business promises at runtime, and helps engineers investigate when they don't.

## The problem
Services can all be healthy while the business operation they serve quietly fails: a payment debited but never completed, an order accepted but never fulfilled. Infrastructure monitoring sees no error. The customer notices first.

## How Knight thinks
- **Contracts** describe business behaviour, for example "every transfer is marked done or failed within 30 seconds".
- **Verdicts** are deterministic: Satisfied, Violated or Inconclusive. Missing evidence is never treated as failure.
- **Investigations** explain a deviation and stay separate from the verdict. Late recovery does not erase a violation.
- **AI is optional.** It may help explain a deviation, but it never produces a verdict.
- **Safe by default:** read-only, local-first, no SDK required, and an off switch.

## Status
Early design. Knight itself is not runnable yet. The payments system it will watch is being built in [testbed](testbed). Architecture decisions are recorded in [docs/adr](docs/adr).

## Repository layout
- `docs/adr/`: architecture decision records and their index.
- `docs/testbed-design.md`: the design of the payments testbed.
- `testbed/`: the payments testbed itself.
