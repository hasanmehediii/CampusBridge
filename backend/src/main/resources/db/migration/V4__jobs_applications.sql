-- V4: jobs, required skills, applications and their status history.
-- Owner: Mim (recruitment and matching). Depends only on V1 (users, organizations, skills, student_profiles,
-- cv_files). Nothing here references V2/V3 tables; the assessment module links invitations to applications.

CREATE TABLE jobs (
    id               uuid PRIMARY KEY,
    org_id           uuid          NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT,
    title            varchar(160)  NOT NULL,
    description      varchar(8000) NOT NULL,
    employment_type  varchar(16)   NOT NULL CHECK (employment_type IN ('INTERNSHIP', 'FULL_TIME', 'PART_TIME')),
    experience_level varchar(16)   NOT NULL CHECK (experience_level IN ('ENTRY', 'JUNIOR', 'MID')),
    work_mode        varchar(16)   NOT NULL CHECK (work_mode IN ('ONSITE', 'REMOTE', 'HYBRID')),
    location         varchar(120)  NOT NULL,
    salary_min       integer CHECK (salary_min >= 0),
    salary_max       integer CHECK (salary_max >= 0),
    deadline         timestamptz   NOT NULL,
    status           varchar(16)   NOT NULL CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED')),
    published_at     timestamptz,
    created_by       uuid          NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    created_at       timestamptz   NOT NULL,
    updated_at       timestamptz   NOT NULL,
    version          bigint        NOT NULL DEFAULT 0,
    CONSTRAINT jobs_salary_range CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_max >= salary_min),
    CONSTRAINT jobs_published_at CHECK (status = 'DRAFT' OR published_at IS NOT NULL)
);
CREATE INDEX jobs_status_deadline_idx ON jobs (status, deadline);
CREATE INDEX jobs_org_idx ON jobs (org_id, created_at);

-- Part of the job aggregate: replaced as a set when the job is edited. Jobs themselves are never deleted.
CREATE TABLE job_skills (
    job_id    uuid    NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
    skill_id  uuid    NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
    required  boolean NOT NULL,
    min_level integer NOT NULL CHECK (min_level BETWEEN 1 AND 3),
    PRIMARY KEY (job_id, skill_id)
);
CREATE INDEX job_skills_skill_idx ON job_skills (skill_id, job_id);

-- requirement_snapshot holds the job title, organization, deadline and skill requirements at the moment of
-- applying, so later job edits never change what the student applied to.
CREATE TABLE applications (
    id                   uuid PRIMARY KEY,
    job_id               uuid        NOT NULL REFERENCES jobs (id) ON DELETE RESTRICT,
    student_id           uuid        NOT NULL REFERENCES student_profiles (user_id) ON DELETE RESTRICT,
    cv_file_id           uuid        NOT NULL REFERENCES cv_files (id) ON DELETE RESTRICT,
    requirement_snapshot jsonb       NOT NULL,
    status               varchar(16) NOT NULL CHECK (status IN ('APPLIED', 'INVITED', 'ASSESSED', 'SHORTLISTED',
                                                                 'OFFERED', 'REJECTED', 'WITHDRAWN')),
    created_at           timestamptz NOT NULL,
    updated_at           timestamptz NOT NULL,
    version              bigint      NOT NULL DEFAULT 0,
    CONSTRAINT applications_job_student_uk UNIQUE (job_id, student_id)
);
CREATE INDEX applications_student_status_idx ON applications (student_id, status);
CREATE INDEX applications_job_status_idx ON applications (job_id, status);

CREATE TABLE application_events (
    id             uuid PRIMARY KEY,
    application_id uuid        NOT NULL REFERENCES applications (id) ON DELETE RESTRICT,
    actor_id       uuid        NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    from_status    varchar(16),
    to_status      varchar(16) NOT NULL,
    created_at     timestamptz NOT NULL
);
CREATE INDEX application_events_application_idx ON application_events (application_id, created_at);
