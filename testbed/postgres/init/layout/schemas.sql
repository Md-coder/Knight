-- Each service has a private schema for its own records. It creates its own
-- tables there, from its db/schema.sql, when it starts.
REVOKE ALL ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA coordinator AUTHORIZATION coordinator;
CREATE SCHEMA debit AUTHORIZATION debit;
CREATE SCHEMA credit AUTHORIZATION credit;

-- The bank's balances are the one thing two services share. Debit and credit can
-- read accounts and change balances. The coordinator cannot see them.
CREATE SCHEMA ledger;
CREATE TABLE ledger.accounts (
  id      text PRIMARY KEY,
  balance bigint NOT NULL CHECK (balance >= 0) -- in the smallest unit, e.g. kobo
);
GRANT USAGE ON SCHEMA ledger TO debit, credit;
GRANT SELECT, UPDATE (balance) ON ledger.accounts TO debit, credit;

-- Made-up accounts to play with.
INSERT INTO ledger.accounts (id, balance) VALUES
  ('ada', 1000000),
  ('bola', 1000000),
  ('chidi', 0);
