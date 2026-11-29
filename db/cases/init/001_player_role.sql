-- Роль игрока для песочницы. Права на конкретные схемы case_<slug>
-- выдаёт case-builder при сборке кейса.
CREATE ROLE player LOGIN PASSWORD 'player';
ALTER ROLE player SET statement_timeout = '3s';
ALTER ROLE player SET work_mem = '16MB';
ALTER ROLE player SET idle_in_transaction_session_timeout = '5s';

REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON DATABASE lastcase_cases FROM PUBLIC;
GRANT CONNECT ON DATABASE lastcase_cases TO player;
