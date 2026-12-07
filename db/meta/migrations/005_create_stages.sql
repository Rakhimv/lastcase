BEGIN;

CREATE TABLE stages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id uuid NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    position integer NOT NULL CHECK (position > 0),
    title text NOT NULL CHECK (length(btrim(title)) > 0),
    question text NOT NULL DEFAULT '',
    check_type text NOT NULL DEFAULT 'value'
        CHECK (check_type IN ('value', 'resultset')),
    answer text NOT NULL DEFAULT '',
    reference_sql text NOT NULL DEFAULT '',
    UNIQUE (case_id, position)
);

COMMIT;