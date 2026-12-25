-- The credit service's own records. Balances live in ledger.accounts, which it
-- shares with the debit service.

-- One row per transfer handled. The primary key is what stops a repeated
-- message from paying the receiver twice.
CREATE TABLE IF NOT EXISTS credits (
  transfer_id uuid PRIMARY KEY,
  account_id  text NOT NULL,
  amount      bigint NOT NULL CHECK (amount > 0),
  outcome     text NOT NULL CHECK (outcome IN ('credited', 'unknown_account')),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

-- Replies waiting to go to Kafka. Written in the same transaction as the credit.
CREATE TABLE IF NOT EXISTS outbox (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payload      jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  published_at timestamptz
);
CREATE INDEX IF NOT EXISTS outbox_unpublished ON outbox (id) WHERE published_at IS NULL;
