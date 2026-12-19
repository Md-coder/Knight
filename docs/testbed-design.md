# Payments testbed design

**Author:** Madu David ([@Md-coder](https://github.com/Md-coder))

**Status:** Proposed. Design agreed by David on a voice call (2026-12-19); written up by Claude from his words and awaiting his review.

The testbed is a small payments system that Knight watches. It exists to give Knight real business behaviour to verify, and real failures to investigate.

## Services

- **Coordinator:** takes transfer requests over HTTP and drives each transfer to its end.
- **Debit service:** takes money from the sender's account.
- **Credit service:** adds money to the receiver's account.

## Service layout

Decided by David, 2026-12-19.

- The services run like real microservices: each lives in its own folder and runs as an independent service.
- They share one Postgres instance, but each service has its own schema and its own database user, so it physically cannot touch another service's tables.
- The services are started together, for example with Docker Compose.

## The first contract

An accepted transfer completes within 30 seconds.

- **Accepted:** the coordinator has durably recorded the transfer attempt. No money has moved yet. The 30-second clock starts here.
- **Completed:** the coordinator's record marks the whole transfer done. See [ADR-021](adr/ADR-021-coordinator-record-defines-completion.md).
- **Observation window:** 60 seconds for now (decided by David, 2026-12-19). This is a testbed and the real log lag is unknown until it is measured; Counted from acceptance: the 30-second deadline, plus about 15 seconds of expected log lag (so late evidence by around 45 seconds), plus 15 seconds of margin for anything unexpected. Revisit once log lag is measured. The window must stay at least the 30-second deadline plus the maximum log lag ([ADR-014](adr/ADR-014-investigation-eligibility-termination-or-window-expiry.md)).

## Request flow

1. The sender's HTTP request reaches the coordinator with an idempotency key. A retried request never creates a second transfer.
2. The coordinator saves the transfer and an outbox row in one database transaction.
3. A relay reads the outbox and publishes the event to Kafka.
4. The debit service and the credit service consume their events and report back to the coordinator.

## Kafka

- Single node, running in Docker.
- Messages are keyed by account ID, so order holds for each account.
- 12 partitions, which divide evenly across 1, 2, 3, 4 or 6 consumers.
- Each event is keyed by the account whose balance it changes: the debit event by the sender's account ID, the credit event by the receiver's account ID. Kafka hashes the key onto one of the 12 partitions. (Decided by David, 2026-12-19.)

## Debit and credit services

- The debit service records the transfer ID under a unique constraint and debits the account in the same transaction. A repeated event therefore cannot debit twice.
- It prevents overdraft with a row lock: `SELECT ... FOR UPDATE` on the account row, check the balance, then update. Chosen for now because it is the approach David knows (decided by David, 2026-12-19). A conditional update (`UPDATE accounts SET balance = balance - x WHERE id = ? AND balance >= x`; zero rows updated means insufficient funds) would work equally well.
- The credit service works the same way.

## Failures and recovery (saga)

- **Definite credit failure:** the coordinator issues a compensating refund to the sender.
- **Timeout or no reply:** the transfer stays pending and the coordinator asks again. This is safe because of the idempotency keys. A refund happens only on a definite failure, never on a timeout.
- **Reconciliation job:** compares the ledgers and flags transfers stuck in pending. Rare cases go to a human.

## Poison messages

- Only transient errors, such as a database timeout, are retried: up to 3 tries, then the message goes to a dead letter queue (DLQ).
- Obviously bad events go straight to the DLQ.
- The coordinator is told, so the transfer is marked failed or flagged for reconciliation.

## Ground truth

What really happened to each transfer is recorded outside Knight's evidence path, so Knight's verdicts can be checked against it. Knight only sees logs.

- The source of record is the coordinator's own record of each transfer, in its database, not its logs.
- It is cross-checked against the debit service's and the credit service's own records, so the truth is checked in three places. This guards against a coordinator bug that corrupts both its record and its logs.
- Decided by David, 2026-12-19.

## Open items

- **Logging:** the testbed's logging is written the way an ordinary team would write it, before and independently of Knight's contracts ([ADR-006](adr/ADR-006-no-mandatory-knight-sdk.md)). Whether that alone is enough to avoid tidy, Knight-friendly logs is still open.
