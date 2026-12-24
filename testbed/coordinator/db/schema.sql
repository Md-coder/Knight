-- The coordinator's own records. No other service can read them.
CREATE TABLE IF NOT EXISTS transfers (
  id                  uuid PRIMARY KEY,
  idempotency_key     text NOT NULL UNIQUE,
  sender_account_id   text NOT NULL,
  receiver_account_id text NOT NULL,
  amount              bigint NOT NULL CHECK (amount > 0), -- in the smallest unit, e.g. kobo
  status              text NOT NULL DEFAULT 'accepted'
                      CHECK (status IN ('accepted', 'debited', 'done', 'failed')),
  failure_reason      text,
  -- All times come from the coordinator's own clock.
  received_at         timestamptz NOT NULL, -- the request arrived: the 30 seconds start here
  finished_at         timestamptz,          -- marked done or failed
  CHECK (sender_account_id <> receiver_account_id),
  CHECK ((status IN ('done', 'failed')) = (finished_at IS NOT NULL)),
  CHECK ((status = 'failed') = (failure_reason IS NOT NULL))
);

-- Events waiting to go to Kafka. Written in the same transaction as the transfer.
CREATE TABLE IF NOT EXISTS outbox (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payload      jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  published_at timestamptz
);
CREATE INDEX IF NOT EXISTS outbox_unpublished ON outbox (id) WHERE published_at IS NULL;
