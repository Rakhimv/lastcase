BEGIN;

CREATE TABLE cases (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id uuid NOT NULL REFERENCES users(id),
    title text NOT NULL CHECK (length(btrim(title)) > 0),
    status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'review', 'published')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX cases_author_id_idx ON cases (author_id);

COMMIT;