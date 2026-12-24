# Payments testbed design

**Author:** Madu David ([@Md-coder](https://github.com/Md-coder))

**Status:** Approved by David (2026-12-24). Design agreed by David on voice calls (2026-12-19, updated 2026-12-24); written up by Claude from his words.

The testbed is a small payments system that Knight watches. It exists to give Knight real business behaviour to verify, and real failures to investigate. It starts small and grows from there.

This first testbed is a transfer between two accounts in the same bank. The coordinator is the bank's gateway: every request goes through it.

## Services

- **Coordinator:** takes transfer requests over HTTP and drives each transfer to its end.
- **Debit service:** takes money from the sender's account.
- **Credit service:** adds money to the receiver's account.

### Deliberate simplifications

- **Debit and credit are separate services only to make this a distributed system.** Inside a real bank they would normally be one core ledger. The split gives messages real boundaries to cross, and gives things a place to fail, which is what Knight needs to watch.
- **One database for everything,** because it is easy to work with. The cost is that all three services lose their database together.
- **Kafka is here for hands-on learning.** A project this size does not need it.

## Service layout

Decided by David, 2026-12-19. Database sharing changed by David, 2026-12-24.

- The services run like real microservices: each lives in its own folder and runs as an independent service.
- They share one Postgres database, and each service has its own database user.
- The debit and credit services share one balances table, so an account has one balance and can both send and receive. The table lives in its own schema, `ledger`, which only the debit and credit logins can use. (Decided by David, 2026-12-24.) This replaces the earlier rule that no service touches another's tables. The trade-off is that changing that table affects both services.
- The coordinator's transfer records stay private to it. The other services cannot read or change them, and the coordinator cannot see the balances.
- The debit and credit services each keep a private table of the transfers they have handled, in their own schema.
- The services are started together with Docker Compose.

## The first contract

Every transfer the coordinator receives is marked done or failed within 30 seconds of arriving. (Decided by David, 2026-12-24. It replaces "an accepted transfer completes within 30 seconds". See [ADR-021](adr/ADR-021-coordinator-record-defines-completion.md).)

- **Received:** the request reaches the coordinator. The 30-second clock starts here. The coordinator saves this time with the transfer.
- **Accepted:** the coordinator has durably recorded the transfer. No money has moved yet.
- **Done:** the coordinator has heard back that both the debit and the credit succeeded, and has marked the transfer done.
- **Cancelling:** no reply came from the debit service in time. The transfer is not finished, so this state does not keep the promise.
- **Failed:** the transfer has ended without moving money, or the sender has their money back. A clean failure in time, such as insufficient funds, keeps the promise.
- **Observation window:** 60 seconds for now (decided by David, 2026-12-19). This is a testbed and the real log lag is unknown until it is measured. Counted from the moment the clock starts: the 30-second deadline, plus about 15 seconds of expected log lag (so late evidence by around 45 seconds), plus 15 seconds of margin for anything unexpected. Revisit once log lag is measured. The window must stay at least the 30-second deadline plus the maximum log lag ([ADR-014](adr/ADR-014-investigation-eligibility-termination-or-window-expiry.md)).

## Request flow

1. The sender's HTTP request reaches the coordinator with an idempotency key. A retried request never creates a second transfer.
2. The coordinator saves the transfer and an outbox row in one database transaction.
3. A relay reads the outbox and publishes the event to Kafka.
4. The debit service consumes its event, debits the sender and replies to the coordinator.
5. The credit service does the same for the receiver.
6. Once both have succeeded, the coordinator marks the transfer done.

Replies go through Kafka too. (Decided by David, 2026-12-24: one channel in both directions keeps it simple, and a reply is not lost if the coordinator is briefly down.) Kafka can only protect a reply it has received, so a service saves its reply in its own outbox, in the same transaction as the balance change. A reply can arrive twice, so the coordinator ignores repeats.

## Kafka

- Single node, running in Docker.
- Messages are keyed by account ID, so order holds for each account.
- 12 partitions, which divide evenly across 1, 2, 3, 4 or 6 consumers.
- Each event is keyed by the account whose balance it changes: the debit event by the sender's account ID, the credit event by the receiver's account ID. Kafka hashes the key onto one of the 12 partitions. (Decided by David, 2026-12-19.)

## Debit and credit services

- The debit service records the transfer ID under a unique constraint and debits the account in the same transaction. A repeated event therefore cannot debit twice. A refused debit is recorded too, so a repeat cannot succeed later.
- It prevents overdraft with a row lock: `SELECT ... FOR UPDATE` on the account row, check the balance, then update. Chosen for now because it is the approach David knows (decided by David, 2026-12-19). A conditional update (`UPDATE accounts SET balance = balance - x WHERE id = ? AND balance >= x`; zero rows updated means insufficient funds) would work equally well.
- The credit service works the same way. Because both services lock the row first, a debit and a credit on the same account cannot overwrite each other.

## Failures and recovery (saga)

- **Refused debit,** such as insufficient funds: the coordinator marks the transfer failed straight away. No money moved, so there is no retry and no refund.
- **Definite credit failure:** the coordinator issues a compensating refund to the sender. The transfer is marked failed only once the sender has been refunded. (Decided by David, 2026-12-24: calling it finished earlier would be a lie.) If the refund takes it past 30 seconds, the promise is broken.
- **Deadline on every debit message:** the moment the transfer's 30 seconds run out. If the debit service reads the message after that, it takes nothing and replies "nothing taken", so the coordinator can finish the transfer. (Decided by David, 2026-12-24.) The debit service compares the deadline with its own clock, so clock drift between services can shift the cut-off slightly.
  - Credit messages carry no deadline. By then the sender has already been debited, so a late credit still goes through. The transfer ends as done, but late, so the promise is broken.
- **No reply from the debit service within 30 seconds:** the coordinator marks the transfer *cancelling* and never sends the credit. Knight calls the promise broken. (Decided by David, 2026-12-24. For the debit, this replaces waiting and asking again.)
  - The debit message is still in Kafka and cannot be taken back. The deadline stops most late debits, but the debit may have happened just in time with only its reply late. That is why the transfer is not marked failed yet, and why a refund can still be needed.
  - It becomes *failed* only once the debit service confirms that it took nothing, or that it took the money and the refund is done.
- **No reply from the credit service:** the transfer stays pending and the coordinator asks again. This is safe because of the idempotency keys. The credit may have happened, so there is no refund until the credit has definitely failed.
- **Reconciliation job:** compares the ledgers and flags transfers stuck in pending or cancelling. Rare cases go to a human.

### Choices made while building (proposed)

The approved design does not cover these. Claude chose them on 2026-12-25 while building, and they await David's review.

- **Refunds use the debit topics.** A refund request goes to the debit service on the same topic, with the same key, as the debit it undoes, so it can never overtake that debit.
- **A credit that can never succeed also uses *cancelling*.** If the receiver's account does not exist, the transfer is *cancelling* while the sender is refunded, then *failed*.
- **Resend timing.** The coordinator checks its records every 2 seconds. It asks for a credit again 5 seconds after the first try, then waits 10 seconds, then 15, up to a minute between tries.
- **A repeated request gets the earlier reply again.** The debit and credit services move no money for it.

## Poison messages

- Only transient errors, such as a database timeout, are retried: up to 3 tries, then the message goes to a dead letter queue (DLQ).
- Obviously bad events go straight to the DLQ.
- The coordinator is told, so the transfer is marked failed or flagged for reconciliation.

## Ground truth

What really happened to each transfer is recorded outside Knight's evidence path, so Knight's verdicts can be checked against it. Knight only sees logs.

- The source of record is the coordinator's own record of each transfer, in its database, not its logs.
- It is cross-checked against the debit service's and the credit service's own records, so the truth is checked in three places. This guards against a coordinator bug that corrupts both its record and its logs.
- Decided by David, 2026-12-19.

## Logging

The testbed's logging is written the way an ordinary team would write it, before and independently of Knight's contracts ([ADR-006](adr/ADR-006-no-mandatory-knight-sdk.md)). Confirmed by David, 2026-12-24.

## Open items

- How the logs physically reach Knight. The testbed can be built without this.
