BEGIN;

-- Автором становится каждый. Роль player остаётся, чтобы админ мог забрать право создавать дела
ALTER TABLE users
    ALTER COLUMN role SET DEFAULT 'author',
    ADD COLUMN blocked_at timestamptz;

UPDATE users SET role = 'author' WHERE role = 'player';

-- Почему админ вернул дело автору
ALTER TABLE cases
    ADD COLUMN review_note text NOT NULL DEFAULT '';

COMMIT;
