BEGIN;

CREATE TABLE hints (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    stage_id uuid NOT NULL REFERENCES stages(id) ON DELETE CASCADE,
    position integer NOT NULL CHECK (position > 0),
    body text NOT NULL CHECK (length(btrim(body)) > 0),
    UNIQUE (stage_id, position)
);

COMMIT;