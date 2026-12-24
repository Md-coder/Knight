-- The debit service's own records. Balances live in ledger.accounts, which it
-- shares with the credit service.

-- One row per transfer handled, including refused ones. The primary key is what
-- stops a repeated event from debiting twice.
CREATE TABLE IF NOT EXISTS debits (
  transfer_id uuid PRIMARY KEY,
  account_id  text NOT NULL,
  amount      bigint NOT NULL CHECK (amount > 0),
  outcome     text NOT NULL CHECK (outcome IN
                ('debited', 'refunded', 'nothing_taken', 'insufficient_funds', 'unknown_account')),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  refunded_at timestamptz,
  CHECK ((outcome = 'refunded') = (refunded_at IS NOT NULL))
);

-- Replies waiting to go to Kafka. Written in the same transaction as the debit.
CREATE TABLE IF NOT EXISTS outbox (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payload      jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  published_at timestamptz
);
CREATE INDEX IF NOT EXISTS outbox_unpublished ON outbox (id) WHERE published_at IS NULL;
