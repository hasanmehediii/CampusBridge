-- V1: identity, organizations, student profile, skill catalog table, CV metadata and audit events.
-- Owner: Akram. Decision (2026-12-03): `skills` lives here so `student_skills` can reference it;
-- the learning module owns the catalog seed and GET /skills.

CREATE TABLE users (
    id            uuid PRIMARY KEY,
    email         varchar(254) NOT NULL,
    password_hash varchar(100) NOT NULL,
    display_name  varchar(120) NOT NULL,
    role          varchar(16)  NOT NULL CHECK (role IN ('STUDENT', 'RECRUITER', 'ADMIN')),
    enabled       boolean      NOT NULL DEFAULT true,
    created_at    timestamptz  NOT NULL,
    updated_at    timestamptz  NOT NULL,
    version       bigint       NOT NULL DEFAULT 0,
    CONSTRAINT users_email_normalized CHECK (email = lower(btrim(email)))
);
CREATE UNIQUE INDEX users_email_uk ON users (email);

CREATE TABLE organizations (
    id          uuid PRIMARY KEY,
    name        varchar(160) NOT NULL,
    website     varchar(300),
    description varchar(2000),
    status      varchar(16)  NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED')),
    created_by  uuid         NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    approved_by uuid         REFERENCES users (id) ON DELETE RESTRICT,
    approved_at timestamptz,
    created_at  timestamptz  NOT NULL,
    updated_at  timestamptz  NOT NULL,
    version     bigint       NOT NULL DEFAULT 0
);
CREATE INDEX organizations_status_idx ON organizations (status, created_at);

CREATE TABLE org_members (
    org_id      uuid        NOT NULL REFERENCES organizations (id) ON DELETE RESTRICT,
    user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    member_role varchar(16) NOT NULL CHECK (member_role IN ('OWNER', 'MEMBER')),
    created_at  timestamptz NOT NULL,
    PRIMARY KEY (org_id, user_id)
);
CREATE INDEX org_members_user_idx ON org_members (user_id);

CREATE TABLE skills (
    id         uuid PRIMARY KEY,
    slug       varchar(80)  NOT NULL UNIQUE,
    name       varchar(120) NOT NULL,
    category   varchar(60)  NOT NULL,
    created_at timestamptz  NOT NULL
);

CREATE TABLE student_profiles (
    user_id         uuid PRIMARY KEY REFERENCES users (id) ON DELETE RESTRICT,
    university      varchar(160),
    degree          varchar(120),
    department      varchar(120),
    semester        integer CHECK (semester BETWEEN 1 AND 16),
    graduation_year integer CHECK (graduation_year BETWEEN 1990 AND 2100),
    cgpa            numeric(3, 2) CHECK (cgpa >= 0 AND cgpa <= 4),
    github_url      varchar(300),
    portfolio_url   varchar(300),
    bio             varchar(2000),
    created_at      timestamptz NOT NULL,
    updated_at      timestamptz NOT NULL,
    version         bigint      NOT NULL DEFAULT 0
);

CREATE TABLE student_skills (
    student_id     uuid        NOT NULL REFERENCES student_profiles (user_id) ON DELETE RESTRICT,
    skill_id       uuid        NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
    declared_level integer     NOT NULL DEFAULT 0 CHECK (declared_level BETWEEN 0 AND 3),
    verified_level integer     NOT NULL DEFAULT 0 CHECK (verified_level BETWEEN 0 AND 3),
    evidence_at    timestamptz,
    updated_at     timestamptz NOT NULL,
    PRIMARY KEY (student_id, skill_id)
);
CREATE INDEX student_skills_skill_idx ON student_skills (skill_id);

CREATE TABLE cv_files (
    id            uuid PRIMARY KEY,
    student_id    uuid         NOT NULL REFERENCES student_profiles (user_id) ON DELETE RESTRICT,
    storage_key   varchar(100) NOT NULL UNIQUE,
    original_name varchar(255) NOT NULL,
    size_bytes    bigint       NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
    mime_type     varchar(60)  NOT NULL CHECK (mime_type = 'application/pdf'),
    sha256        char(64)     NOT NULL,
    created_at    timestamptz  NOT NULL
);
CREATE INDEX cv_files_student_idx ON cv_files (student_id, created_at);

CREATE TABLE audit_events (
    id            uuid PRIMARY KEY,
    actor_id      uuid        REFERENCES users (id) ON DELETE RESTRICT,
    action        varchar(60) NOT NULL,
    resource_type varchar(40) NOT NULL,
    resource_id   uuid,
    detail        varchar(500),
    created_at    timestamptz NOT NULL
);
CREATE INDEX audit_events_resource_idx ON audit_events (resource_type, resource_id, created_at);
