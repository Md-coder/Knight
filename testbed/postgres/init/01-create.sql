-- Runs once, when the Postgres volume is first created.
\getenv coordinator_password COORDINATOR_DB_PASSWORD
\getenv debit_password DEBIT_DB_PASSWORD
\getenv credit_password CREDIT_DB_PASSWORD

CREATE ROLE coordinator LOGIN PASSWORD :'coordinator_password';
CREATE ROLE debit LOGIN PASSWORD :'debit_password';
CREATE ROLE credit LOGIN PASSWORD :'credit_password';

ALTER ROLE coordinator SET search_path = coordinator;
ALTER ROLE debit SET search_path = debit, ledger;
ALTER ROLE credit SET search_path = credit, ledger;

-- "testbed" is the real one. "testbed_test" is for the automated tests, so they
-- never touch the transfers you are experimenting with.
CREATE DATABASE testbed_test;

\connect testbed
\ir layout/schemas.sql
\connect testbed_test
\ir layout/schemas.sql
