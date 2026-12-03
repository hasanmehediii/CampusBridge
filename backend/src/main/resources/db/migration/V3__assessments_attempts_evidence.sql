-- V3: assessments, invitations, attempts, answers and verified skill evidence.
-- Owner: Sojib. Rules are in docs/ARCHITECTURE.md section 6.
-- V4 (jobs, applications) was applied first, so nothing here references `applications`:
-- assessment_invitations.application_id stays a plain UUID until a later migration adds the foreign key.

-- A test definition. PLATFORM tests belong to a skill and level and create verified evidence on a pass.
-- COMPANY tests belong to one organization and never create evidence.
-- Publishing freezes the question list, points, duration and pass mark: a published row is never edited.
CREATE TABLE assessments (
    id               uuid PRIMARY KEY,
    slug             varchar(120),
    type             varchar(16)   NOT NULL CHECK (type IN ('PLATFORM', 'COMPANY')),
    owner_org_id     uuid          REFERENCES organizations (id) ON DELETE RESTRICT,
    skill_id         uuid          REFERENCES skills (id) ON DELETE RESTRICT,
    level            integer       CHECK (level BETWEEN 1 AND 3),
    title            varchar(160)  NOT NULL,
    description_md   text          NOT NULL DEFAULT '' CHECK (length(description_md) <= 20000),
    duration_seconds integer       NOT NULL CHECK (duration_seconds BETWEEN 60 AND 14400),
    pass_percent     integer       NOT NULL CHECK (pass_percent BETWEEN 0 AND 100),
    status           varchar(16)   NOT NULL CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED')),
    published_at     timestamptz,
    created_by       uuid          REFERENCES users (id) ON DELETE RESTRICT,
    created_at       timestamptz   NOT NULL,
    updated_at       timestamptz   NOT NULL,
    CONSTRAINT assessments_owner CHECK (
        (type = 'PLATFORM' AND owner_org_id IS NULL AND skill_id IS NOT NULL AND level IS NOT NULL)
        OR (type = 'COMPANY' AND owner_org_id IS NOT NULL)),
    CONSTRAINT assessments_published_at CHECK (status = 'DRAFT' OR published_at IS NOT NULL)
);
CREATE UNIQUE INDEX assessments_slug_uk ON assessments (slug) WHERE slug IS NOT NULL;
CREATE INDEX assessments_platform_idx ON assessments (skill_id, level) WHERE type = 'PLATFORM';
CREATE INDEX assessments_org_idx ON assessments (owner_org_id) WHERE owner_org_id IS NOT NULL;

-- The frozen question list. Questions are immutable once stored, so (question_id, points) is the frozen version.
CREATE TABLE assessment_questions (
    assessment_id uuid    NOT NULL REFERENCES assessments (id) ON DELETE RESTRICT,
    question_id   uuid    NOT NULL REFERENCES questions (id) ON DELETE RESTRICT,
    position      integer NOT NULL CHECK (position >= 0),
    points        integer NOT NULL CHECK (points BETWEEN 1 AND 100),
    PRIMARY KEY (assessment_id, question_id),
    CONSTRAINT assessment_questions_position_uk UNIQUE (assessment_id, position)
);
CREATE INDEX assessment_questions_question_idx ON assessment_questions (question_id);

-- Company tests only: one invitation, one attempt. application_id is the job application the invitation came from.
CREATE TABLE assessment_invitations (
    id             uuid PRIMARY KEY,
    assessment_id  uuid        NOT NULL REFERENCES assessments (id) ON DELETE RESTRICT,
    student_id     uuid        NOT NULL REFERENCES student_profiles (user_id) ON DELETE RESTRICT,
    application_id uuid,
    invited_by     uuid        NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    status         varchar(16) NOT NULL CHECK (status IN ('INVITED', 'STARTED', 'SUBMITTED', 'EXPIRED', 'GRADED')),
    expires_at     timestamptz,
    created_at     timestamptz NOT NULL,
    updated_at     timestamptz NOT NULL,
    CONSTRAINT assessment_invitations_student_uk UNIQUE (assessment_id, student_id)
);
CREATE INDEX assessment_invitations_student_idx ON assessment_invitations (student_id, status);
CREATE INDEX assessment_invitations_application_idx ON assessment_invitations (application_id)
    WHERE application_id IS NOT NULL;

-- One sitting of a test. The server sets started_at and deadline_at; the client only displays them.
-- IN_PROGRESS → GRADED (or PENDING while a coding answer waits for the judge).
-- ended_by says whether the student submitted or the deadline passed.
CREATE TABLE attempts (
    id             uuid PRIMARY KEY,
    assessment_id  uuid          NOT NULL REFERENCES assessments (id) ON DELETE RESTRICT,
    student_id     uuid          NOT NULL REFERENCES student_profiles (user_id) ON DELETE RESTRICT,
    invitation_id  uuid          UNIQUE REFERENCES assessment_invitations (id) ON DELETE RESTRICT,
    status         varchar(16)   NOT NULL CHECK (status IN ('IN_PROGRESS', 'PENDING', 'GRADED')),
    started_at     timestamptz   NOT NULL,
    deadline_at    timestamptz   NOT NULL,
    ended_at       timestamptz,
    ended_by       varchar(16)   CHECK (ended_by IN ('SUBMIT', 'EXPIRY')),
    outcome        varchar(16)   CHECK (outcome IN ('PASSED', 'FAILED', 'PENDING')),
    earned         numeric(8, 2),
    possible       integer       CHECK (possible > 0),
    percent        numeric(5, 2) CHECK (percent BETWEEN 0 AND 100),
    grader_version varchar(40),
    graded_at      timestamptz,
    CONSTRAINT attempts_deadline CHECK (deadline_at > started_at),
    CONSTRAINT attempts_ended CHECK ((status = 'IN_PROGRESS') = (ended_at IS NULL)),
    CONSTRAINT attempts_graded CHECK (status <> 'GRADED' OR (outcome IN ('PASSED', 'FAILED') AND percent IS NOT NULL
                                                           AND graded_at IS NOT NULL))
);
-- At most one open attempt per student and test, so a repeated start returns the same attempt.
CREATE UNIQUE INDEX attempts_open_uk ON attempts (assessment_id, student_id) WHERE status = 'IN_PROGRESS';
CREATE INDEX attempts_student_idx ON attempts (student_id, assessment_id, started_at DESC);
CREATE INDEX attempts_deadline_idx ON attempts (deadline_at) WHERE status = 'IN_PROGRESS';

-- The last saved answer per question. Only answers saved before the deadline exist here.
CREATE TABLE answers (
    attempt_id          uuid        NOT NULL REFERENCES attempts (id) ON DELETE RESTRICT,
    question_id         uuid        NOT NULL REFERENCES questions (id) ON DELETE RESTRICT,
    selected_option_key varchar(16),
    code                text        CHECK (length(code) <= 65536),
    earned              numeric(8, 2),
    saved_at            timestamptz NOT NULL,
    PRIMARY KEY (attempt_id, question_id)
);

-- Verified skill evidence: one row per passed platform attempt. student_skills.verified_level is raised in the
-- same transaction and never lowered.
CREATE TABLE skill_evidence (
    id            uuid PRIMARY KEY,
    student_id    uuid          NOT NULL REFERENCES student_profiles (user_id) ON DELETE RESTRICT,
    skill_id      uuid          NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
    level         integer       NOT NULL CHECK (level BETWEEN 1 AND 3),
    assessment_id uuid          NOT NULL REFERENCES assessments (id) ON DELETE RESTRICT,
    attempt_id    uuid          NOT NULL UNIQUE REFERENCES attempts (id) ON DELETE RESTRICT,
    percent       numeric(5, 2) NOT NULL CHECK (percent BETWEEN 0 AND 100),
    created_at    timestamptz   NOT NULL
);
CREATE INDEX skill_evidence_student_idx ON skill_evidence (student_id, skill_id, created_at DESC);
