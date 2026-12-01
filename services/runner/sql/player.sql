CREATE ROLE player LOGIN;

ALTER ROLE player IN DATABASE cases SET statement_timeout = '3s';
ALTER ROLE player IN DATABASE cases SET work_mem = '16MB';
ALTER ROLE player IN DATABASE cases SET default_transaction_read_only = on;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE TEMPORARY ON DATABASE cases FROM PUBLIC;

GRANT CONNECT ON DATABASE cases TO player;
GRANT USAGE ON SCHEMA case_test TO player;
GRANT SELECT ON ALL TABLES IN SCHEMA case_test TO player;