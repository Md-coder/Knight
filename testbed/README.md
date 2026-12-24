# Payments testbed

**Author:** Madu David ([@Md-coder](https://github.com/Md-coder))

A small payments system for Knight to watch. The design and the reasons behind it are in [docs/testbed-design.md](../docs/testbed-design.md).

| Folder | What it does | Port |
| --- | --- | --- |
| `coordinator/` | Takes transfer requests and owns the transfer records | 3000 |
| `debit/` | Takes money from the sender | 3001 |
| `credit/` | Will add money to the receiver. For now it only starts and answers `/health` | 3002 |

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

`docker compose down` stops everything. Adding `-v` also deletes the data, which you need after changing anything in `postgres/init`.

## The Kafka code

The four places where messages go in and out of Kafka are not written yet. Each file says what it is given.

1. `coordinator/src/debit-request-producer.ts`
2. `debit/src/debit-request-consumer.ts`
3. `debit/src/debit-reply-producer.ts`
4. `coordinator/src/debit-reply-consumer.ts`

Until then the services start without them, and accepted transfers wait in the coordinator's outbox. Once all four are written, a refused transfer ends as `failed`, and a successful debit stops at `debited` until the credit path exists.

To see what is in a topic:

```sh
docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh \
  --bootstrap-server localhost:19092 --topic debit-requested --from-beginning
```

## Test it

You need Node 22.18 or newer. The tests read the passwords from `.env` and use their own database, so they leave your transfers alone.

```sh
docker compose up -d --wait postgres   # needs .env, see above
cd coordinator   # or debit
npm install
npm run typecheck
npm test
```
