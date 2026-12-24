-- Runs once, when the Postgres volume is first created.
CREATE ROLE coordinator LOGIN PASSWORD 'coordinator';
CREATE ROLE debit LOGIN PASSWORD 'debit';
CREATE ROLE credit LOGIN PASSWORD 'credit';

ALTER ROLE coordinator SET search_path = coordinator;
ALTER ROLE debit SET search_path = debit, bank;
ALTER ROLE credit SET search_path = credit, bank;

-- "testbed" is the real one. "testbed_test" is for the automated tests, so they
-- never touch the transfers you are experimenting with.
CREATE DATABASE testbed_test;

\connect testbed
\ir layout/schemas.sql
\connect testbed_test
\ir layout/schemas.sql
