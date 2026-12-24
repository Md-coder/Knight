-- The coordinator's own records. No other service can read them.
CREATE TABLE IF NOT EXISTS transfers (
  id                  uuid PRIMARY KEY,
  idempotency_key     text NOT NULL UNIQUE,
  sender_account_id   text NOT NULL,
  receiver_account_id text NOT NULL,
  amount              bigint NOT NULL CHECK (amount > 0), -- in the smallest unit, e.g. kobo
  -- accepted:   waiting for the debit
  -- debited:    the sender has paid, waiting for the credit
  -- cancelling: we gave up, and are making sure the sender has their money
  -- done, failed: finished
  status              text NOT NULL DEFAULT 'accepted'
                      CHECK (status IN ('accepted', 'debited', 'cancelling', 'done', 'failed')),
  failure_reason      text,
  -- All times come from the coordinator's own clock.
  received_at         timestamptz NOT NULL, -- the request arrived: the 30 seconds start here
  finished_at         timestamptz,          -- marked done or failed
  credit_tries        int NOT NULL DEFAULT 0, -- how many times we asked for the credit
  credit_resend_at    timestamptz,            -- when to ask again if there is no reply
  CHECK (sender_account_id <> receiver_account_id),
  CHECK ((status IN ('done', 'failed')) = (finished_at IS NOT NULL)),
  CHECK ((status IN ('cancelling', 'failed')) = (failure_reason IS NOT NULL))
);

-- Messages waiting to go to Kafka. Written in the same transaction as the
-- change to the transfer, so we never have one without the other.
CREATE TABLE IF NOT EXISTS outbox (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  topic        text NOT NULL,
  payload      jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT clock_timestamp(),
  published_at timestamptz
);
CREATE INDEX IF NOT EXISTS outbox_unpublished ON outbox (topic, id) WHERE published_at IS NULL;
