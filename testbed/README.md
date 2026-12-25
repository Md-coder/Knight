# Payments testbed

**Author:** Madu David ([@Md-coder](https://github.com/Md-coder))

A small payments system for Knight to watch. The design and the reasons behind it are in [docs/testbed-design.md](../docs/testbed-design.md).

| Folder | What it does | Port |
| --- | --- | --- |
| `coordinator/` | Takes transfer requests and owns the transfer records | 3000 |
| `debit/` | Takes money from the sender | 3001 |
| `credit/` | Adds money to the receiver | 3002 |

## Run it

You need Docker.

```sh
cd testbed
cp .env.example .env   # then choose your own passwords in .env
docker compose up --build
```

Send a transfer. Amounts are in the smallest unit, such as kobo. The accounts are `ada`, `bola` and `chidi`, and `chidi` has no money.

```sh
curl -X POST localhost:3000/transfers \
  -H 'content-type: application/json' \
  -H 'idempotency-key: my-first-transfer' \
  -d '{"senderAccountId":"ada","receiverAccountId":"bola","amount":5000}'
```

Check on it with `curl localhost:3000/transfers/<id>`. To see the balances:

```sh
docker compose exec postgres psql -U postgres testbed -c 'SELECT * FROM ledger.accounts'
```

`docker compose down` stops everything. Adding `-v` also deletes the data, which you need after changing anything in `postgres/init` or a `db/schema.sql`.

## Follow one transfer through the code

Ada sends money to Bola.

1. `coordinator/src/transfers.ts`, `acceptTransfer`: saves the transfer as **accepted**, together with a message asking for the debit.
2. `debit/src/debits.ts`, `applyDebit`: takes Ada's money and replies "debited". Past the deadline, it takes nothing and replies "nothing taken".
3. `coordinator/src/replies.ts`, `applyDebitReply`: marks the transfer **debited** and asks for the credit.
4. `credit/src/credits.ts`, `applyCredit`: pays Bola and replies "credited".
5. `coordinator/src/replies.ts`, `applyCreditReply`: marks the transfer **done**.

When a reply does not come, `coordinator/src/checks.ts` steps in. It runs every 2 seconds.

- No debit reply after 30 seconds: the transfer becomes **cancelling**. If the money turns out to have been taken, the coordinator asks for a refund. The transfer becomes **failed** once Ada is known to have her money.
- No credit reply: the coordinator asks again, until Bola is paid.

In every service, messages to send are first saved in an outbox table, and `relay.ts` passes them on to the Kafka code.

## The Kafka code

The eight places where messages go in and out of Kafka are not written yet. Each file says what it is given.

| Part | File | Direction |
| --- | --- | --- |
| 1 | `coordinator/src/debit-request-producer.ts` | sends debit requests and refund requests |
| 2 | `debit/src/debit-request-consumer.ts` | receives them |
| 3 | `debit/src/debit-reply-producer.ts` | sends the replies |
| 4 | `coordinator/src/debit-reply-consumer.ts` | receives them |
| 5 | `coordinator/src/credit-request-producer.ts` | sends credit requests |
| 6 | `credit/src/credit-request-consumer.ts` | receives them |
| 7 | `credit/src/credit-reply-producer.ts` | sends the replies |
| 8 | `coordinator/src/credit-reply-consumer.ts` | receives them |

Parts 5 to 8 repeat the pattern of parts 1 to 4. The services start without them. Until parts 1 to 4 are written, every transfer becomes `cancelling` after 30 seconds, because no debit reply can arrive.

To see what is in a topic:

```sh
docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh \
  --bootstrap-server localhost:19092 --topic debit-requested --from-beginning
```

## Test it

You need Node 22.18 or newer. The tests read the passwords from `.env` and use their own database, so they leave your transfers alone.

```sh
docker compose up -d --wait postgres   # needs .env, see above
cd coordinator   # or debit, or credit
npm install
npm run typecheck
npm test
```
