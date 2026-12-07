BEGIN;

CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    display_name text,
    email text NOT NULL,
    role text NOT NULL DEFAULT 'player'
        CHECK (role IN ('player', 'author', 'admin')),
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password_hash text NOT NULL;

ALTER TABLE users
    ALTER COLUMN email SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx
    ON users (lower(email));

COMMIT;