#!/bin/bash
# Роль игрока для песочницы. Выполняется один раз при создании тома cases-db.
# Права на схемы case_<slug> выдаёт загрузчик кейсов: pnpm --filter runner cases:load
set -euo pipefail

psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v pw="$CASES_PLAYER_PASSWORD" <<'SQL'
CREATE ROLE player LOGIN PASSWORD :'pw';

ALTER ROLE player IN DATABASE cases SET statement_timeout = '3s';
ALTER ROLE player IN DATABASE cases SET work_mem = '16MB';
ALTER ROLE player IN DATABASE cases SET default_transaction_read_only = on;
ALTER ROLE player IN DATABASE cases SET idle_in_transaction_session_timeout = '5s';

REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON DATABASE cases FROM PUBLIC;
GRANT CONNECT ON DATABASE cases TO player;
SQL
