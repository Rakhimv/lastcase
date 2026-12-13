BEGIN;

-- Версия черновика: студия по ней замечает правки, сделанные через MCP
ALTER TABLE cases
    ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

-- Личные токены авторов для MCP. Сам токен не храним, только хеш
CREATE TABLE api_tokens (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL CHECK (length(btrim(name)) > 0),
    token_hash text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_used_at timestamptz
);

CREATE INDEX api_tokens_user_id_idx ON api_tokens (user_id);

COMMIT;
