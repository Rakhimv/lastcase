BEGIN;

ALTER TABLE stages
    ADD COLUMN evidence_title text NOT NULL DEFAULT '',
    ADD COLUMN evidence_description text NOT NULL DEFAULT '',
    ADD COLUMN evidence_image text,
    ADD COLUMN evidence_icon text
        CHECK (evidence_icon IN (
            'badge', 'door', 'chat', 'money',
            'report', 'scale', 'crane', 'people'
        ));

COMMIT;