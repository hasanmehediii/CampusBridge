# CampusBridge architecture

This is the source of truth for scope, architecture and domain rules. [AGENTS.md](../AGENTS.md) has the working rules, [API.md](API.md) the endpoints and [STATUS.md](STATUS.md) what is built. Sections marked **(planned)** describe agreed designs that are not built yet.

## 1. Product

CampusBridge connects job requirements to measured skill evidence. Jobs state the skill levels they need. Students prove levels through timed, server-graded platform tests. The gap is shown with links to the lessons that close it. Companies screen applicants with their own tests on the same platform. *Prove skills, not CGPA.*

- **Student journey:** profile and CV → lessons and practice → platform test → verified skill → explained job match → apply → company test → status.
- **Recruiter journey:** register → admin approval → publish jobs with required skills → review applicants → invite to a company test → review results → update the status.
- **Not** a certification service and not an automated hiring decision maker. The match is advisory; people make every hiring decision.
- **First market:** CSE students and junior IT roles in Bangladesh.
  - The UI is in English and Bangla and supports Unicode.
  - Times are stored in UTC and shown in local time.
- **No paid APIs, credit cards or mandatory cloud services.** Local Docker Compose is the baseline.

### Scope

| Capability | P0 (MVP) | P1 (after the core flow works) |
| --- | --- | --- |
| Identity | Student, recruiter, admin; organization membership; admin approval | Email verification, SSO |
| Profile | Academic profile, private PDF CV, declared skills, links | CV parsing, portfolio checks |
| Learning | 7 tracks, lessons, progress, interactive labs | Adaptive recommendations, peer mentoring |
| Practice | MCQs with explanations and Python 3, Java and JavaScript coding practice with sample and custom cases. Execution requires a verified private judge | Additional runtimes |
| Assessment | Timed theory tests, server grading, verified evidence, company tests | Question pools, manual rubric grading |
| Recruitment | Job CRUD, filters, explained match, apply, applicant review | Notifications, interviews, exports |
| Admin | Organization approval | Moderation, analytics |

P1 also covers AI features, email, chat, gamification, video, proctoring and rich admin. None of them start until P0 works.

## 2. System

One Java 21 Spring Boot **modular monolith** and one PostgreSQL database. There are no microservices, brokers or caches, which keeps transactions and local startup simple. The React app and the API share one origin through an Nginx gateway. The optional practice judge runs on separate infrastructure and is disabled by default (§8).

The optional hosted demo uses Vercel as the same-origin gateway and runs the Docker image on Render. PostgreSQL remains the primary database, including CV metadata and access rules. The cloud `StoragePort` adapter stores private PDF bytes in MongoDB Atlas. See the [deployment guide](DEPLOYMENT.md).

```mermaid
flowchart LR
  U[Student / Recruiter / Admin] --> G[Nginx gateway: React build + /api proxy]
  G --> API[Spring Boot API]
  subgraph API[Spring Boot modular monolith]
    I[identity, profile, organization, admin]
    L[learning, practice]
    T[assessment, judge]
    R[recruitment, matching]
  end
  API --> DB[(PostgreSQL)]
  API --> CV[Private CV volume]
  L -. optional practice runs .-> J[Isolated Judge0 host]
```

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript (strict), Vite 7, Tailwind 4, React Router 7, TanStack Query 5, react-markdown; Monaco 0.53 bundled (no CDN) and lazy-loaded on coding questions |
| Backend | Java 21, Spring Boot 3.5 (Web, Security, Validation, JDBC/JPA, Actuator), Flyway, Maven Wrapper |
| Data | PostgreSQL 17; CVs on a private volume behind `StoragePort` |
| Tests | JUnit 5, MockMvc, Testcontainers PostgreSQL, Vitest, Playwright |
| Run | Docker Compose: `db` and `api` on private networks, `gateway` published on loopback only |

**Module rules:**
- Feature packages are `identity`, `profile`, `organization`, `admin`, `learning`, `practice`, `assessment`, `judge`, `recruitment`, `matching` and `common`. Each is laid out as controller → service → repository, with DTOs at the boundary.
- Modules call each other only through services, never through another module's repository or tables.
- Classes use constructor injection.
- Entities are never serialized.
- Multi-write invariants run in one transaction.

**Cloud:** a cloud preview is optional and only allowed if it is free and safe. Never expose the judge, the database or the CV storage publicly.

## 3. Roles and authorization

| Role | May access |
| --- | --- |
| STUDENT | Own profile, CVs, progress, practice, tests, applications |
| RECRUITER | Only the organizations they belong to: jobs, applicants, the submitted CV snapshots of those applicants, and company tests |
| ADMIN | Organization approval. No CV access |

- Roles come from the server session. The role, owner ID and score are never taken from the client. Admins cannot self-register; the first admin is created at startup from `CAMPUSBRIDGE_ADMIN_EMAIL` and `CAMPUSBRIDGE_ADMIN_PASSWORD`.
- `SecurityConfig` sets these rules:
  - Public: `/actuator/health`, the CSRF endpoint, login, logout and registration.
  - `/api/v1/admin/**` needs ADMIN, `/api/v1/students/me/**` needs STUDENT and `/api/v1/organizations/**` needs RECRUITER.
  - Everything else under `/api/v1` needs a sign-in. Services then check ownership.
- Organization access is checked in the service with `OrganizationService.requireMember` or `requireApprovedMember`. A non-member, or a resource from another organization, gets **404**. A pending organization gets 403 `ORGANIZATION_NOT_APPROVED` for job work.
- UUIDs are not authorization. Cross-organization reads and writes must fail. This is covered by integration tests.

**Sign-in flow.** The session lives in an HttpOnly cookie; the browser never stores a token.

```mermaid
sequenceDiagram
  participant B as Browser (React)
  participant G as Nginx gateway
  participant A as API (identity)
  participant D as PostgreSQL
  B->>G: GET /api/v1/auth/csrf
  G->>A: proxy (same origin)
  A-->>B: {headerName, token} + session cookie
  B->>A: POST /auth/login {email, password} + X-CSRF-TOKEN
  A->>A: LoginRateLimiter: 429 RATE_LIMITED after repeated failures
  A->>D: find user by normalized email, check bcrypt hash
  alt wrong email or password
    A-->>B: 401 INVALID_CREDENTIALS (same message for both)
  else correct
    A->>A: change the session id, store the principal (id, role)
    A-->>B: Me (id, email, role, display name)
  end
  B->>A: GET /csrf again (the token changes after sign-in)
  B->>A: later requests: cookie + CSRF header on every write
  A->>A: SecurityConfig checks the role path, then the service checks ownership
```

## 4. Data model

Flyway is the schema source of truth (`ddl-auto` is `validate`). An applied migration is never edited; changes go in the next number.

| Migration | Owner | Tables |
| --- | --- | --- |
| V1 identity, organization, profile | Akram | `users` (with `display_name`), `organizations`, `org_members`, `skills`, `student_profiles`, `student_skills` (declared and verified level 0–3, `evidence_at`), `cv_files`, `audit_events` |
| V2 learning, questions, progress | Sojib | `tracks`, `modules`, `lessons`, `lesson_progress`, `questions` (`purpose` PRACTICE/ASSESSMENT, `explanation_md`, private `answer_key_json`), `question_options`, `coding_cases` (`hidden`, `weight`) |
| V3 assessments, evidence | Sojib | `assessments` (PLATFORM or COMPANY, frozen once published), `assessment_questions`, `assessment_invitations`, `attempts` (one open attempt per student and test), `answers`, `skill_evidence` (one row per passed platform attempt) |
| V4 jobs, applications | Mim | `jobs`, `job_skills`, `applications` (jsonb requirement snapshot, unique job/student), `application_events` |
| V5 company test invitations | Sojib | Links `assessment_invitations` to `applications` |
| V6 demo coding fixtures | Sojib | `demo_coding_references`, `demo_coding_case_results` |

**Ordering notes:**
- V4 was applied before V3, so Flyway runs with `out-of-order: true`: a database created in between applies V3 after V4. V3 does not reference `applications`; V5 then adds the `assessment_invitations.application_id` foreign key; the column stays nullable.

**Conventions:** UUID primary keys, `Instant` in UTC, explicit constraints and indexes, and no destructive cascades on application history.

### Table map

Arrows show relationships between the tables. Detailed diagrams omit `created_at`, `updated_at` and the optimistic-lock `version` columns.

```mermaid
erDiagram
  users ||--o| student_profiles : "is a student"
  users ||--o{ org_members : "member of"
  organizations ||--|{ org_members : has
  users ||--o{ audit_events : acts
  skills ||--o{ student_skills : ""
  student_profiles ||--o{ student_skills : ""
  student_profiles ||--o{ cv_files : uploads
  skills ||--o{ tracks : teaches
  tracks ||--|{ modules : ""
  modules ||--|{ lessons : ""
  lessons ||--o{ lesson_progress : ""
  student_profiles ||--o{ lesson_progress : ""
  skills ||--o{ questions : ""
  questions ||--o{ question_options : ""
  questions ||--o{ coding_cases : ""
  questions ||--o| demo_coding_references : "reference source"
  coding_cases ||--o| demo_coding_case_results : "fixture output"
  assessments ||--|{ assessment_questions : freezes
  questions ||--o{ assessment_questions : ""
  assessments ||--o{ assessment_invitations : ""
  assessments ||--o{ attempts : ""
  student_profiles ||--o{ attempts : takes
  attempts ||--o{ answers : ""
  attempts ||--o| skill_evidence : "a pass creates"
  organizations ||--o{ jobs : posts
  jobs ||--|{ job_skills : requires
  skills ||--o{ job_skills : ""
  jobs ||--o{ applications : ""
  student_profiles ||--o{ applications : submits
  cv_files ||--o{ applications : "snapshot of"
  applications ||--|{ application_events : history
  applications |o--o{ assessment_invitations : "application_id"
```

### V1: identity, organizations and profiles (Akram)

```mermaid
erDiagram
  users {
    uuid id PK
    varchar email UK "lower-case, trimmed"
    varchar password_hash "bcrypt"
    varchar display_name
    varchar role "STUDENT, RECRUITER, ADMIN"
    boolean enabled
  }
  organizations {
    uuid id PK
    varchar name
    varchar website
    varchar description
    varchar status "PENDING, APPROVED, REJECTED, SUSPENDED"
    uuid created_by FK
    uuid approved_by FK "admin"
    timestamptz approved_at
  }
  org_members {
    uuid org_id PK, FK
    uuid user_id PK, FK
    varchar member_role "OWNER, MEMBER"
  }
  skills {
    uuid id PK
    varchar slug UK "one of the seven track slugs"
    varchar name
    varchar category
  }
  student_profiles {
    uuid user_id PK, FK
    varchar university
    varchar degree
    varchar department
    int semester "1-16"
    int graduation_year
    numeric cgpa "0-4, never used in matching"
    varchar github_url
    varchar portfolio_url
    varchar bio
  }
  student_skills {
    uuid student_id PK, FK
    uuid skill_id PK, FK
    int declared_level "0-3, set by the student"
    int verified_level "0-3, only from evidence, never lowered"
    timestamptz evidence_at
  }
  cv_files {
    uuid id PK
    uuid student_id FK
    varchar storage_key UK "file name on the private volume"
    varchar original_name
    bigint size_bytes "max 5 MB"
    varchar mime_type "application/pdf"
    char sha256
  }
  audit_events {
    uuid id PK
    uuid actor_id FK
    varchar action
    varchar resource_type
    uuid resource_id
    varchar detail
  }
  users ||--o| student_profiles : ""
  users ||--o{ org_members : ""
  organizations ||--|{ org_members : ""
  users ||--o{ organizations : "creates, approves"
  student_profiles ||--o{ student_skills : ""
  skills ||--o{ student_skills : ""
  student_profiles ||--o{ cv_files : ""
  users ||--o{ audit_events : ""
```

### V2: learning, questions and progress (Sojib)

```mermaid
erDiagram
  tracks {
    uuid id PK
    uuid skill_id FK
    varchar slug UK "equals the skill slug"
    varchar title
    varchar summary
    int position
    boolean published
  }
  modules {
    uuid id PK
    uuid track_id FK
    varchar title
    int position "unique per track"
  }
  lessons {
    uuid id PK
    uuid module_id FK
    varchar slug UK
    varchar title
    int minutes
    text body_md "sanitized Markdown"
    int position
    boolean published
  }
  lesson_progress {
    uuid student_id PK, FK
    uuid lesson_id PK, FK
    timestamptz completed_at "null = unmarked"
  }
  questions {
    uuid id PK
    varchar slug UK "platform content only"
    uuid owner_org_id FK "null = platform question"
    uuid skill_id FK
    varchar kind "MCQ, CODING"
    varchar purpose "PRACTICE, ASSESSMENT"
    varchar label
    varchar difficulty "EASY, MEDIUM, HARD"
    int points
    text prompt_md
    text explanation_md "server-only for tests"
    jsonb answer_key_json "server-only"
    varchar language "coding only"
  }
  question_options {
    uuid question_id PK, FK
    varchar option_key PK
    varchar label
    int position
  }
  coding_cases {
    uuid id PK
    uuid question_id FK
    int position
    text input
    text expected
    boolean hidden "hidden cases are server-only"
    int weight
  }
  skills ||--o{ tracks : ""
  tracks ||--|{ modules : ""
  modules ||--|{ lessons : ""
  lessons ||--o{ lesson_progress : ""
  student_profiles ||--o{ lesson_progress : ""
  skills ||--o{ questions : ""
  organizations |o--o{ questions : "owns company questions"
  questions ||--o{ question_options : ""
  questions ||--o{ coding_cases : ""
```

### V3: assessments, attempts and evidence (Sojib)

```mermaid
erDiagram
  assessments {
    uuid id PK
    varchar slug UK "platform tests"
    varchar type "PLATFORM, COMPANY"
    uuid owner_org_id FK "COMPANY only"
    uuid skill_id FK "PLATFORM only"
    int level "1-3, PLATFORM only"
    varchar title
    text description_md
    int duration_seconds
    int pass_percent
    varchar status "DRAFT, PUBLISHED, CLOSED"
    timestamptz published_at
    uuid created_by FK
  }
  assessment_questions {
    uuid assessment_id PK, FK
    uuid question_id PK, FK
    int position
    int points "frozen at publish"
  }
  assessment_invitations {
    uuid id PK
    uuid assessment_id FK
    uuid student_id FK
    uuid application_id "no FK yet (V4 came first)"
    uuid invited_by FK
    varchar status "INVITED, STARTED, SUBMITTED, EXPIRED, GRADED"
    timestamptz expires_at
  }
  attempts {
    uuid id PK
    uuid assessment_id FK
    uuid student_id FK
    uuid invitation_id FK, UK "company tests"
    varchar status "IN_PROGRESS, PENDING, GRADED"
    timestamptz started_at "set by the server"
    timestamptz deadline_at "set by the server"
    timestamptz ended_at
    varchar ended_by "SUBMIT, EXPIRY"
    varchar outcome "PASSED, FAILED, PENDING"
    numeric earned
    int possible
    numeric percent
    varchar grader_version
    timestamptz graded_at
  }
  answers {
    uuid attempt_id PK, FK
    uuid question_id PK, FK
    varchar selected_option_key
    text code "coding, later"
    numeric earned
    timestamptz saved_at "before the deadline only"
  }
  skill_evidence {
    uuid id PK
    uuid student_id FK
    uuid skill_id FK
    int level
    uuid assessment_id FK
    uuid attempt_id FK, UK
    numeric percent
  }
  assessments ||--|{ assessment_questions : ""
  questions ||--o{ assessment_questions : ""
  skills |o--o{ assessments : "platform"
  organizations |o--o{ assessments : "company"
  assessments ||--o{ assessment_invitations : ""
  student_profiles ||--o{ assessment_invitations : ""
  assessment_invitations |o--o| attempts : "one attempt"
  assessments ||--o{ attempts : ""
  student_profiles ||--o{ attempts : ""
  attempts ||--o{ answers : ""
  questions ||--o{ answers : ""
  attempts ||--o| skill_evidence : ""
  skills ||--o{ skill_evidence : ""
  student_profiles ||--o{ skill_evidence : ""
```

A partial unique index allows one `IN_PROGRESS` attempt per student and test.

### V4: jobs and applications (Mim)

```mermaid
erDiagram
  jobs {
    uuid id PK
    uuid org_id FK
    varchar title
    varchar description
    varchar employment_type "INTERNSHIP, FULL_TIME, PART_TIME"
    varchar experience_level "ENTRY, JUNIOR, MID"
    varchar work_mode "ONSITE, REMOTE, HYBRID"
    varchar location
    int salary_min
    int salary_max
    timestamptz deadline
    varchar status "DRAFT, PUBLISHED, CLOSED"
    timestamptz published_at
    uuid created_by FK
  }
  job_skills {
    uuid job_id PK, FK
    uuid skill_id PK, FK
    boolean required "weight 2, preferred 1"
    int min_level "1-3"
  }
  applications {
    uuid id PK
    uuid job_id FK "unique with student_id"
    uuid student_id FK
    uuid cv_file_id FK "the CV submitted"
    jsonb requirement_snapshot "job skills at apply time"
    varchar status "APPLIED ... WITHDRAWN"
  }
  application_events {
    uuid id PK
    uuid application_id FK
    uuid actor_id FK
    varchar from_status
    varchar to_status
  }
  organizations ||--o{ jobs : ""
  jobs ||--|{ job_skills : ""
  skills ||--o{ job_skills : ""
  jobs ||--o{ applications : ""
  student_profiles ||--o{ applications : ""
  cv_files ||--o{ applications : ""
  applications ||--|{ application_events : ""
  users ||--o{ application_events : ""
```

## 5. Learning and practice

**Tracks.** Seven tracks, one skill each. The track slug equals the skill slug, so a match gap can link to the track:

`programming-fundamentals`, `dsa`, `sql`, `networking`, `operating-systems`, `ai-ml`, `backend-design`

**Catalog and content:**
- `SkillCatalog` upserts the seven skills by slug on every start.
- `LearningContentImporter` loads `backend/src/main/resources/demo/learning/*.yml` when `DEMO_SEED_ENABLED=true`.
  - Tracks and lessons are upserted by slug.
  - Questions are insert-only by slug, because attempts refer to them.
- The format is in the [demo content README](../backend/src/main/resources/demo/README.md).

**Lessons:**
- Lessons are sanitized Markdown; raw HTML is dropped.
- Completing a lesson records progress only. It is never a verified skill.
- Declared skills and verified skills are kept and shown separately.

**Practice is stateless.** Only platform PRACTICE questions are listed. The answer endpoint returns correctness, the correct option and the explanation. It stores nothing and never creates evidence. Lists and question payloads never contain answer keys, explanations or hidden cases.

**Interactive labs.** Six lessons have a browser-only lab: binary search, BFS grid, CPU scheduling, subnet calculator, TCP handshake and SQL WHERE/ORDER BY.
- `frontend/src/features/learning/labs/registry.ts` maps lesson slugs to lazy components. The original plan used a Markdown `:::visualizer` directive; the slug map was chosen so that content files stay unchanged.
- Labs run fixed example logic. They never execute student code or SQL, and they say so on screen.

**SQL.** SQL is taught as labelled output-prediction and theory questions. The app never runs SQL against its own database. Executable SQL would need an isolated, read-only fixture database.

## 6. Assessments and evidence (V3)

Platform tests, company tests (multiple choice) and invitations are built. Coding questions in tests wait for the judge.

**Types:**
- **Practice:** immediate feedback, no evidence.
- **Platform test:** one per skill and level. A pass creates verified evidence.
- **Company test:** by invitation only. Results go only to the candidate and that organization, and never create evidence.

**Lifecycle:**
- A test is DRAFT, then PUBLISHED, then CLOSED. Publishing freezes the question versions, points, duration, pass mark and visibility.
- Platform tests come from the `assessment` block of each content file. `LearningContentImporter` inserts each one once by slug, already published; a changed test needs a new slug. Questions are immutable once stored, so `assessment_questions(question_id, points)` is the frozen version.
- An invitation moves from INVITED to STARTED, then to SUBMITTED or EXPIRED, then to GRADED. There is one attempt per invitation.

**Attempt rules:**
- **Start.** The server sets `started_at` and `deadline_at` from an injectable `Clock`. The response includes `serverNow`, so the client can correct its countdown. Starting again returns the open attempt.
- **Save.** `PUT` saves one answer at a time, upserted. Saves after the deadline return 409 `ATTEMPT_EXPIRED`.
- **Submit.** Submit is idempotent: a repeat returns the existing result. The attempt row is locked while grading, and grading writes evidence in the same transaction.
- **Expiry.** An expired attempt is finalised on its next access, and a scheduled sweep catches abandoned ones. Only answers saved before the deadline are graded.
- **Secrecy.** Candidate DTOs are separate types with no answer keys, correct flags or hidden cases. A test asserts that.
- **Score-only results.** A result shows the score, the outcome and the evidence, but not which questions were right, so a retake cannot reveal the key.
- **Retakes.** A passed platform test cannot be taken again. After a failed attempt the student waits `campusbridge.assessment.retake-cooldown` (`ASSESSMENT_RETAKE_COOLDOWN`, default 24 hours) and gets 409 `RETAKE_COOLDOWN` with the time until then. The best pass counts; questions are not shuffled yet.
- **Ownership.** Another student's attempt is 404, and every write needs CSRF.
- **Judge.** A test with coding questions returns 503 `JUDGE_DISABLED` on start. All seven platform tests are MCQ-only.
- **Sweep.** `AttemptExpirySweeper` grades open attempts past their deadline every minute (`campusbridge.assessment.expiry-sweep-ms`), each in its own transaction.

**Grading** (`GradingService`, built and tested):
- MCQ: full points if the chosen option matches the key, otherwise 0.
- Coding: points × passed case weight ÷ total case weight. A compile error scores 0. An infrastructure error stays ungraded and retryable; it is never counted as wrong.
- Percent = 100 × earned ÷ possible. The attempt passes if the percent reaches the threshold.
- Each result stores the grader version.

**Evidence:**
- A passed platform test writes `skill_evidence`, then calls `StudentSkillService.raiseVerifiedLevel` in the same transaction.
- `raiseVerifiedLevel` never lowers a level (`EvidencePolicy`).
- Matching reads only the verified level.

**UI:**
- `/skills` lists the platform tests with the verified and declared level, best score and state, shows a "Before you start" check, and lists the evidence history.
- `/tests/attempts/:attemptId` is the workspace. The countdown is corrected by `serverNow`, a question palette shows answered questions, keys 1–4 choose, each choice saves at once with a "Saved" indicator, submit asks for confirmation with the unanswered count, and the page submits by itself at the deadline. Screen readers hear the five-minute and one-minute marks.
- `/tests/attempts/:attemptId/result` shows the score ring with the pass mark, the evidence and links to jobs, or the retake time and the track.
- Planned: the recruiter test builder and results.

**Platform test flow** (the demo's main beat):

```mermaid
sequenceDiagram
  participant S as Student (React)
  participant A as AssessmentService
  participant G as GradingService
  participant K as StudentSkillService
  participant D as PostgreSQL
  S->>A: POST /assessments/{id}/attempts
  A->>D: passed already? in cooldown? open attempt?
  A->>D: INSERT attempt (started_at, deadline_at from Clock)
  A-->>S: AttemptView: questions without keys + serverNow
  loop each choice
    S->>A: PUT /attempts/{id}/answers/{questionId}
    A->>D: SELECT attempt FOR UPDATE
    alt now >= deadline
      A->>A: grade (ended_by EXPIRY)
      A-->>S: 409 ATTEMPT_EXPIRED
    else on time
      A->>D: upsert the answer
      A-->>S: Saved
    end
  end
  S->>A: POST /attempts/{id}/submit
  A->>D: SELECT attempt FOR UPDATE (repeat submit: return the stored result)
  A->>G: grade(frozen questions, keys, saved answers, pass mark)
  G-->>A: earned, percent, PASSED or FAILED
  A->>D: UPDATE attempt (status GRADED)
  opt platform test passed
    A->>D: INSERT skill_evidence
    A->>K: raiseVerifiedLevel(student, skill, level)
    K->>D: verified_level = GREATEST(old, new)
  end
  A-->>S: AttemptResult (score only)
  Note over S,D: One transaction. MatchService then reads the new verified level for every job.
```

**Attempt states:**

```mermaid
stateDiagram-v2
  [*] --> IN_PROGRESS: start (server sets deadline)
  IN_PROGRESS --> GRADED: submit
  IN_PROGRESS --> GRADED: deadline passed (next access or the one-minute sweep)
  IN_PROGRESS --> PENDING: a coding answer waits for the judge (later)
  PENDING --> GRADED: regraded
  GRADED --> [*]
```

## 7. Jobs, matching and applications

**Jobs.** A job has a title, description, type, level, work mode, location, an optional salary range, a deadline and up to 15 skills (required or preferred, minimum level 1–3).
- A job is DRAFT, then PUBLISHED, then CLOSED.
- Students see only published jobs of approved organizations whose deadline has not passed.

**Match.** The match is deterministic and explained; it is not AI. `MatchCalculator` computes it:

```text
contribution = min(verified_level / required_level, 1)
weight       = 2 if required, 1 if preferred
match        = round_half_up(100 × Σ(weight × contribution) / Σ weight)
```

- No skills on the job means the match is unavailable, never 100%.
- Example: required Programming L2 and SQL L2, preferred DSA L1. A student with levels 2, 1 and 0 scores (2 + 1 + 0) / 5 = 60%.
- Inputs are verified levels only. Declared skills, company results, CGPA, university, age and gender are never inputs.
- The breakdown shows the matched and missing skills, with a link to each skill's track.

**Applications:**
- One application per student and job, including withdrawn ones. Any match score may apply.
- Applying snapshots the CV reference and the job requirements.
- Status history records the actor (applicant or organization; recruiters are not named) and the time.
- Allowed transitions:

| From | To | Set by |
| --- | --- | --- |
| APPLIED | INVITED → ASSESSED | Assessment module only, through `ApplicationService.recordInvitation` and `recordAssessed` (caller's transaction, safe to retry) |
| APPLIED, INVITED or ASSESSED | SHORTLISTED | Recruiter |
| SHORTLISTED | OFFERED | Recruiter |
| Any nonterminal status | REJECTED | Recruiter |
| Any nonterminal status | WITHDRAWN | Student |

- Recruiters see the applicant profile without CGPA, the submitted CV, the match breakdown and the timeline.

**Application states** (`ApplicationStatus.canMoveTo`):

```mermaid
stateDiagram-v2
  [*] --> APPLIED: student applies
  APPLIED --> INVITED: company test invitation (planned)
  SHORTLISTED --> INVITED: company test invitation (planned)
  INVITED --> ASSESSED: invited attempt graded
  APPLIED --> SHORTLISTED: recruiter
  INVITED --> SHORTLISTED: recruiter
  ASSESSED --> SHORTLISTED: recruiter
  SHORTLISTED --> OFFERED: recruiter
  APPLIED --> REJECTED: recruiter
  INVITED --> REJECTED: recruiter
  ASSESSED --> REJECTED: recruiter
  SHORTLISTED --> REJECTED: recruiter
  APPLIED --> WITHDRAWN: student
  SHORTLISTED --> WITHDRAWN: student
  OFFERED --> [*]
  REJECTED --> [*]
  WITHDRAWN --> [*]
```

OFFERED, REJECTED and WITHDRAWN are final. INVITED and ASSESSED can also move to WITHDRAWN. Those arrows are left out above to keep the diagram readable.

**Apply and review flow:**

```mermaid
sequenceDiagram
  participant S as Student
  participant R as Recruiter
  participant A as ApplicationService
  participant O as OrganizationService
  participant D as PostgreSQL
  S->>A: POST /jobs/{jobId}/applications {cvId}
  A->>D: job published, organization approved, deadline not passed?
  A->>D: already applied? CV owned by this student?
  A->>D: INSERT application (CV reference + snapshot of the job's skills)
  A->>D: INSERT application_event (null → APPLIED), audit
  A-->>S: application with timeline
  R->>A: GET /organizations/{orgId}/jobs/{jobId}/applications
  A->>O: requireApprovedMember(orgId, recruiter)
  Note over A,O: Not a member, or another organization's job: 404
  A-->>R: applicants with match breakdown, no CGPA
  R->>A: PATCH /organizations/{orgId}/applications/{id}/status {SHORTLISTED}
  A->>A: canMoveTo check, else 409 INVALID_TRANSITION
  A->>D: UPDATE status + INSERT application_event
  A-->>R: updated application
  S->>A: GET /students/me/applications
  A-->>S: status SHORTLISTED with timeline
```

## 8. Code execution

The Monaco workspace lets students pick Python 3, Java or JavaScript (Node.js) on the same coding question. Drafts are kept per question and language, while custom cases are shared across languages. With a judge available, **Run code** runs sample or custom inputs and displays stdout, stderr, compiler diagnostics and per-case verdicts. **Submit for grading** checks official cases, including hidden cases, and returns the overall verdict plus public sample results. Practice runs create no skill evidence.

When the judge is unavailable, **Compare output** compares pasted text with the expected text for public samples and custom cases. The comparison stays in the browser and uses the same whitespace rules as the judge. Live execution and official grading require the private judge below.

The demo seed stores a private Python reference and its fixture outputs for each seeded coding practice problem. The browser displays seeded demo output for public samples. The live run endpoint continues to use the judge and its grading cases.

The earlier `POST /submissions` queue design remains planned for timed assessments. Practice uses `POST /practice/questions/{questionId}/code-runs`, an immediate-feedback endpoint under `/api/v1` with a bounded wait. CampusBridge polls the external judge and stores no practice submissions. A judge timeout or failure returns 503. Coding in timed assessments is disabled.

### Enable a private practice judge

1. Use a patched Judge0 CE (1.13.1 or later) on a separate disposable Linux host with private HTTPS access from the CampusBridge API. Verify host isolation and deny submission egress and access to CampusBridge networks, credentials, storage, host mounts and the Docker socket. Configure short retention for requests and results. [Judge0 releases](https://github.com/judge0/judge0/releases)
2. On that host, configure `AUTHN_TOKEN` with the default `X-Auth-Token` header. Set `ENABLE_NETWORK=false`, `ALLOW_ENABLE_NETWORK=false`, `ENABLE_CALLBACKS=false`, `ENABLE_ADDITIONAL_FILES=false`, `ENABLE_COMPILER_OPTIONS=false` and `ENABLE_COMMAND_LINE_ARGUMENTS=false`. Set `COUNT=2` and keep the queue bounded. Enable Python 3 (71), Java (62, `Main.java`) and JavaScript (63, Node.js). CampusBridge checks each runtime in `/languages` and the host's memory and process caps. [Judge0 CE configuration](https://github.com/judge0/judge0/blob/v1.13.1/judge0.conf) · [Judge0 CE runtimes](https://github.com/judge0/judge0/blob/v1.13.1/db/languages/active.rb)
3. In CampusBridge's local `.env`, set `JUDGE_BASE_URL` to the private HTTPS base URL, set `JUDGE_API_TOKEN` to the matching token, and set `JUDGE_ENABLED=true`. Apply the Compose configuration with `docker compose up -d --build`. The adapter checks the reported version and safety settings before sending source. The operator must verify the host and network isolation independently.

The default `JUDGE_ENABLED=false` keeps the editor and case fields available with execution controls disabled. Each case gets 2 seconds of CPU time and 5 seconds of wall time. The requested memory and process or thread limits are 128000 KB and one for Python, 256000 KB and 64 for Java, and 256000 KB and 16 for Node.js. A request takes up to ten cases and 32 KiB of source. The judge limits runtime files to 16 KiB and CampusBridge accepts up to two runs at a time. Never run student code through `Runtime.exec`, `ProcessBuilder`, a shell, `eval`, the app containers or the browser.

## 9. Security and privacy

**Sessions and requests:**
- Server-side HTTP sessions use an HttpOnly, `SameSite=Lax` cookie. Set `SESSION_COOKIE_SECURE=true` behind HTTPS. Sessions expire after `SESSION_TIMEOUT` (default 8 h).
- Sign-in rotates the session ID and the CSRF token.
- Every POST, PUT, PATCH and DELETE needs the CSRF token, including login and registration. No auth token is stored in `localStorage`; only UI preferences are.
- Passwords use BCrypt (`BCRYPT_STRENGTH`, default 12) and must be 10–72 characters.
- Sign-in errors are generic. Five failures per email in 15 minutes block that email for the window. The counter is in memory.

**CVs:**
- PDF only, checked by the `%PDF-` signature. At most 5 MB and 5 CVs per student.
- Stored under a random `<uuid>.pdf`. Storage keys are validated against path traversal.
- Downloads go only through the API:
  - the owner can download their own CVs
  - a recruiter can download a CV only through an application to their organization
  - admins have no access
- Responses are attachments with `nosniff` and `no-store`.
- There is no malware scan, so use synthetic CVs only.

**Data:**
- Organization status changes, job publish and close, application status changes and CV upload and deletion are written to `audit_events`, without file names.
- Every response and log line carries `X-Request-Id`. Never log passwords, CV contents, answers or answer keys.

**Network:**
- PostgreSQL and the API are on internal networks. Only the gateway is published, on loopback.
- `.env`, CVs, dumps and build output are gitignored.
- Seed data is synthetic only.

## 10. Frontend and UI conventions

**Routes:**

| Area | Routes |
| --- | --- |
| Public | `/`, `/docs`, `/login`, `/register` (`?type=recruiter`) |
| Any signed-in role | `/learn`, `/learn/tracks/:trackId`, `/learn/lessons/:lessonId` |
| Student | `/dashboard`, `/profile`, `/practice`, `/practice/:questionId`, `/skills`, `/tests/attempts/:attemptId`, `/tests/attempts/:attemptId/result`, `/jobs`, `/jobs/:jobId`, `/applications` |
| Recruiter | `/recruiter`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/:jobId`, `/recruiter/jobs/:jobId/edit`, `/recruiter/applications/:applicationId` |
| Admin | `/admin/organizations` |

**Data access:**
- One same-origin client (`src/api/client.ts`) fetches and caches the CSRF token and parses the error shape `{code,message,fieldErrors,requestId}`.
- Each feature has its own `api.ts` with TanStack Query key factories, and its own `types.ts` that mirror OpenAPI.
- Never invent endpoints.

**Design system.** Mehedi's redesign is the final UI. Match it:
- **Palette:**
  - Emerald and teal accents. The primary button is `bg-emerald-800` (dark mode `emerald-500`); the hero CTA is `#0c3b2e`.
  - The page background is `#f5faf8`, and `#060f12` in dark mode.
  - Hero sections use a mint gradient with the `bg-cb-grid` grid overlay.
- **Shapes:**
  - Cards are `rounded-2xl` (`rounded-3xl` for featured panels), white with `slate-200` borders and `shadow-xs`. They lift slightly on hover.
  - Pills and chips are `rounded-full`.
- **Shared components:**
  - `components/form.tsx`: fields with server errors, Button, Badge tones, ConfirmButton
  - `components/feedback.tsx`: Loading, Error, Empty and ProgressBar
  - `components/layout.tsx`: page header, card, stat and pagination
  - Navbar and Footer. The full student menu shows from 1280 px; the role chip beside the avatar shows from 1536 px.
- **Language and theme:**
  - Every visible string is in English and Bangla. Shared text lives in `src/lib/translations.ts` through `useLanguage()`. Feature text may live beside the feature, as in `features/learning/text.ts`.
  - Light and dark themes are stored as `cb-theme`; the language as `cb-lang`.
- **Rules:**
  - Use real API data; no placeholder numbers or dead buttons.
  - Every list has loading, error and empty states. Forms show field errors.
  - Everything must be keyboard accessible, with visible focus and one `h1` per page.
  - No horizontal overflow at 390 px.
  - Demo data and simulations are labelled.

## 11. Decisions

| Decision | Result |
| --- | --- |
| Architecture | Modular monolith, one database, same-origin gateway, judge as a separate trust boundary |
| `skills` table | Created in V1 (Akram). Learning owns the catalog seed; `GET /skills` is served by `SkillController` |
| Migration numbers | V1 identity, V2 learning, V3 assessments, V4 jobs, V5 company invitations, V6 demo coding fixtures. V4 shipped before V3 (§4) |
| CSRF | `GET /api/v1/auth/csrf` → `{headerName: "X-CSRF-TOKEN", token}`; refetch after login, logout and registration |
| Current user | `CurrentUser(id, role)` from `@AuthenticationPrincipal AuthenticatedUser`. Errors through `ApiException` and `GlobalExceptionHandler` |
| Skill catalog | Exactly the seven track skills, with the slugs in §5. A legacy `ai-ml-theory` row is renamed to `ai-ml` |
| Verified level | Stored in `student_skills.verified_level`, raised only through `raiseVerifiedLevel`, with `skill_evidence` as the record (V3) |
| Platform test results | Score only, no per-question correctness. A pass is final; a failure waits a configurable cooldown (24 hours by default) |
| Migration order | Flyway `out-of-order: true`, because V3 shipped after V4 |
| Admin bootstrap | From environment variables at startup; no default password |
| Code judge | Optional Python 3, Java and JavaScript practice through private Judge0. Execution defaults to off and practice creates no verified evidence |
| SQL | Labelled theory and output prediction; never executed |
| Applicant view | No CGPA in the recruiter view or the match |
| Questions | `explanation_md` added; practice and test questions are separate (`purpose`) |
| Labs | Mapped by lesson slug instead of a Markdown directive |
| UI | Mehedi's redesign is final; feature owners restyle their pages to match |

Still-open proposals (role templates, the level ladder and others) are listed in [PLAN.md](PLAN.md#open-proposals).
