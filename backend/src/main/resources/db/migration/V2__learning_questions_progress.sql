-- V2: learning tracks, modules, lessons, lesson progress and the question bank.
-- Owner: Sojib. `skills` was created in V1; the learning module seeds the catalog and serves GET /skills.
-- Questions are shared by practice (step 2) and assessments (V3). Answer keys and hidden cases are server-only.

CREATE TABLE tracks (
    id         uuid PRIMARY KEY,
    skill_id   uuid         NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
    slug       varchar(80)  NOT NULL UNIQUE,
    title      varchar(160) NOT NULL,
    summary    varchar(1000) NOT NULL,
    position   integer      NOT NULL CHECK (position >= 0),
    published  boolean      NOT NULL DEFAULT false,
    created_at timestamptz  NOT NULL,
    updated_at timestamptz  NOT NULL
);
CREATE INDEX tracks_published_idx ON tracks (published, position);
CREATE INDEX tracks_skill_idx ON tracks (skill_id);

CREATE TABLE modules (
    id         uuid PRIMARY KEY,
    track_id   uuid         NOT NULL REFERENCES tracks (id) ON DELETE RESTRICT,
    title      varchar(160) NOT NULL,
    position   integer      NOT NULL CHECK (position >= 0),
    created_at timestamptz  NOT NULL,
    updated_at timestamptz  NOT NULL,
    CONSTRAINT modules_track_position_uk UNIQUE (track_id, position)
);

CREATE TABLE lessons (
    id         uuid PRIMARY KEY,
    module_id  uuid         NOT NULL REFERENCES modules (id) ON DELETE RESTRICT,
    slug       varchar(80)  NOT NULL UNIQUE,
    title      varchar(160) NOT NULL,
    minutes    integer      NOT NULL CHECK (minutes BETWEEN 1 AND 600),
    body_md    text         NOT NULL CHECK (length(body_md) <= 100000),
    position   integer      NOT NULL CHECK (position >= 0),
    published  boolean      NOT NULL DEFAULT false,
    created_at timestamptz  NOT NULL,
    updated_at timestamptz  NOT NULL
);
CREATE INDEX lessons_module_idx ON lessons (module_id, position);

-- One row per student and lesson. completed_at NULL means the student unmarked it.
-- Completion is progress only; it never creates verified skill evidence.
CREATE TABLE lesson_progress (
    student_id   uuid        NOT NULL REFERENCES student_profiles (user_id) ON DELETE RESTRICT,
    lesson_id    uuid        NOT NULL REFERENCES lessons (id) ON DELETE RESTRICT,
    completed_at timestamptz,
    updated_at   timestamptz NOT NULL,
    PRIMARY KEY (student_id, lesson_id)
);
CREATE INDEX lesson_progress_lesson_idx ON lesson_progress (lesson_id);

-- owner_org_id NULL = platform question. slug identifies platform content for idempotent seeding.
-- purpose PRACTICE questions give immediate feedback; ASSESSMENT questions appear only inside assessments.
CREATE TABLE questions (
    id              uuid PRIMARY KEY,
    slug            varchar(120),
    owner_org_id    uuid         REFERENCES organizations (id) ON DELETE RESTRICT,
    skill_id        uuid         NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
    kind            varchar(16)  NOT NULL CHECK (kind IN ('MCQ', 'CODING')),
    purpose         varchar(16)  NOT NULL CHECK (purpose IN ('PRACTICE', 'ASSESSMENT')),
    label           varchar(160),
    difficulty      varchar(8)   NOT NULL CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD')),
    points          integer      NOT NULL CHECK (points BETWEEN 1 AND 100),
    prompt_md       text         NOT NULL CHECK (length(prompt_md) <= 20000),
    explanation_md  text         NOT NULL DEFAULT '' CHECK (length(explanation_md) <= 20000),
    answer_key_json jsonb,
    language        varchar(20),
    version         integer      NOT NULL DEFAULT 1 CHECK (version >= 1),
    created_at      timestamptz  NOT NULL,
    updated_at      timestamptz  NOT NULL,
    CONSTRAINT questions_mcq_key CHECK (kind <> 'MCQ' OR answer_key_json IS NOT NULL),
    CONSTRAINT questions_coding_language CHECK (kind <> 'CODING' OR language IS NOT NULL)
);
CREATE UNIQUE INDEX questions_slug_uk ON questions (slug) WHERE slug IS NOT NULL;
CREATE INDEX questions_skill_idx ON questions (skill_id, purpose, owner_org_id);
CREATE INDEX questions_owner_idx ON questions (owner_org_id) WHERE owner_org_id IS NOT NULL;

CREATE TABLE question_options (
    question_id uuid         NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    option_key  varchar(16)  NOT NULL,
    label       varchar(1000) NOT NULL,
    position    integer      NOT NULL CHECK (position >= 0),
    PRIMARY KEY (question_id, option_key)
);

CREATE TABLE coding_cases (
    id          uuid PRIMARY KEY,
    question_id uuid    NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
    position    integer NOT NULL CHECK (position >= 0),
    input       text    NOT NULL CHECK (length(input) <= 65536),
    expected    text    NOT NULL CHECK (length(expected) <= 16384),
    hidden      boolean NOT NULL,
    weight      integer NOT NULL CHECK (weight BETWEEN 1 AND 100),
    CONSTRAINT coding_cases_position_uk UNIQUE (question_id, position)
);
