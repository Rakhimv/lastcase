CREATE SCHEMA case_test;

CREATE TABLE case_test.people (
    id integer PRIMARY KEY,
    name text NOT NULL
);

CREATE TABLE case_test.clues (
    id integer PRIMARY KEY,
    description text NOT NULL,
    found_by integer NOT NULL REFERENCES case_test.people(id)
);