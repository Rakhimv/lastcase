BEGIN;

ALTER TABLE cases
    ADD COLUMN cover_webp bytea,
    ADD COLUMN dataset_slug text,
    ADD COLUMN published_stages jsonb;

COMMIT;
