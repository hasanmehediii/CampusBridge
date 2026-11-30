# CampusBridge — Product and Architecture Proposal

| | |
|---|---|
| Status | **Proposal for team review.** Nothing here is accepted yet. |
| Date | 2026-12-01 |
| Builds on | [SYSTEM_DESIGN.md](../SYSTEM_DESIGN.md) v1.0, [build plan](../PROJECT_STRUCTURE_AND_BUILD_PLAN.md), [AGENTS.md](../AGENTS.md) |
| Covers | Problem framing, product idea, MVP scope, design changes, full architecture, demo, risks |

**How to review.** Section 11 lists 13 decisions (D1–D13), each with a recommendation. Comment on the pull request with *accept*, *reject* or *change* for each ID. This document changes no code and does not override `SYSTEM_DESIGN.md`. After review, a follow-up PR folds the accepted decisions into `SYSTEM_DESIGN.md`, the build plan, `.env.example` and the API contract.

No migration has been written yet, so every schema change below costs almost nothing now and much more after Phase 1.

---

## 1. Summary

- **Problem.** Junior IT hiring filters on proxies such as CGPA and university name, because checking real skills is expensive for recruiters. Students can't see what a target job needs or how far they are from it.
- **Idea.** Make skills the shared currency. Jobs state required skill levels. Students prove levels through timed, server-graded tests. The gap is shown and linked to the lessons that close it. Companies run their own screening test on the same platform.
- **Tagline.** *Prove skills, not CGPA.*
- **Wedge.** Recruiter screening, not courses. Companies already run first-round tests; hosting them brings the jobs, and the jobs bring the students.
- **Positioning.** Evidence, not certification. The match score helps a student get invited to a test; the company's own test decides who gets the interview. Humans make every hiring decision.
- **Architecture.** Unchanged stack (Java 21, Spring Boot, PostgreSQL, React). This proposal adds role templates, a retake rule, a single source of truth for tested levels, explicit module dependency rules, and an admin bootstrap. It ships the code judge disabled by design.

### What changes compared with SYSTEM_DESIGN v1.0

| Area | v1.0 | Proposed |
|---|---|---|
| Target role | In the student journey, absent from data and API | Role templates; students pick one, recruiters start jobs from one (D1) |
| Skill catalog | Open-ended (example uses Java and Git) | Exactly the 7 testable skills (D2) |
| Levels | 1–3, one test per level, 21 questions total | L1 for all 7 skills, L2 for 3 core skills, L3 deferred (D3) |
| Retakes | Undefined for platform tests | 24-hour cooldown, shuffled order, best pass counts (D4) |
| UI wording | "Verified" | "Tested", with score and date (D5) |
| Applicant list | Profile, CV, match, results | Ranked by evidence; CGPA and university only in the detail view (D6) |
| Code judge | Integrate if safe by hour 32 | Off by design; coding answers marked "needs manual review" (D7) |
| First admin | Not defined | Created from environment settings at startup (D9) |
| Tested level storage | `student_skills.verified_level` plus `skill_evidence` | Derived only from `skill_evidence` (D10) |

---

## 2. Problem

### 2.1 The brief as we understand it

The official hackathon statement is not in the repository. Reconstructed from `AGENTS.md` and `SYSTEM_DESIGN.md`:

> Build one platform that bridges the university-to-industry skills gap for CSE students through practical learning, practice, assessments, verified skill evidence, job matching and company recruitment tests. Initial market: Bangladesh.

**Action for the team:** attach the official statement and judging criteria to this PR. They may reshape this section.

### 2.2 What is unrealistic about it

1. **"Bridge the gap" is unmeasurable.** It doesn't say whose gap, or how anyone would know it got smaller.
2. **It is five products in one:** a course site, a practice site, a testing tool, a job board and an applicant tracker. Free incumbents win on content volume, so content cannot be the advantage.
3. **Chicken-and-egg problem.** Companies won't post without students, and students won't come without jobs.
4. **"Verified" overclaims.** A short, unproctored online test is a signal, not proof. Recruiters will not hire on it.
5. **Unlimited retakes on a tiny question bank measure memory, not skill.** v1.0 seeds 3 questions per track and defines no retake rule.
6. **The student journey names a "target role", but nothing in the data model stores one.** Students can only see a gap against a specific job.

### 2.3 Sharpened problem statement

> **Bangladeshi CSE graduates are often filtered by CGPA and university name, because recruiters hiring juniors have no cheap way to check real skills. Students, meanwhile, can't see which skills a target job needs or how far they are from it.**
>
> **CampusBridge makes skills the shared currency.** Jobs state the skill levels they need. Students prove levels through timed, server-graded tests. The gap between the two is shown and linked to the exact lessons that close it. Companies run their own screening test on the same platform.

### 2.4 Hypotheses (not facts)

These underpin the pitch. Say them on stage as hypotheses unless the team has validated them.

| ID | Hypothesis | Cheapest validation |
|---|---|---|
| H1 | Recruiters screen junior applicants by CGPA or university because skill checks are costly. | 2–3 conversations with tech leads or HR at local software companies |
| H2 | Companies already run their own first-round tests and would host them on a platform. | Same conversations |
| H3 | Students who see a concrete gap to a target role act on it. | 5 student conversations; later, gap-to-test conversion in a pilot |
| H4 | Recruiters trust platform evidence enough to *invite to a test*, not to *hire*. | Recruiter conversations |

---

## 3. Users

| User | Who | Job to be done | Today |
|---|---|---|---|
| **Student** (primary) | Final-year CSE student (semesters 7–8), targeting an internship or junior developer role | "Tell me what to learn for the job I want, and let me prove it." | Applies widely with little feedback; unsure what to study |
| **Recruiter** (primary) | HR or tech lead at a 20–200 person software company hiring juniors | "Find people who can actually do the work without reading hundreds of CVs." | Reads CVs and runs a separate written or online first round |
| **Admin** | Platform operator | "Only legitimate companies can recruit." | — |

**Not in the MVP:** universities as customers, bootcamps, senior hiring, non-CSE roles.

---

## 4. The idea

**One line:** jobs list skills, students prove them, companies test them, all in one place.

### 4.1 The core loop

Every feature either moves a user around this loop or keeps it trustworthy. A broken loop is a failed demo; thin content around a working loop is forgivable.

```mermaid
flowchart LR
  R["Recruiter posts job<br/>from a role template"] --> G["Student sees gap<br/>vs target role or job"]
  G --> L["Lesson and practice<br/>in the linked track"]
  L --> T["Timed platform test<br/>graded on the server"]
  T --> E["Tested level<br/>with score and date"]
  E --> M["Match score rises<br/>explained per skill"]
  M --> A["Apply with<br/>CV snapshot"]
  A --> C["Recruiter invites to<br/>company test"]
  C --> D["Recruiter decides<br/>student sees status"]
  D -.-> R
```

### 4.2 Wedge: recruiter screening

Courses are a crowded market. Screening is a cost recruiters already pay. CampusBridge hosts the company's first-round test and shows applicants ranked by tested evidence. That gives companies a reason to post jobs, and jobs give students a reason to learn and test.

**Path to users (pitch only, not built):** university CSE clubs and campus job fairs. Companies already visit campuses, so CampusBridge can run the screening test for the fair.

### 4.3 Positioning

| CampusBridge is | CampusBridge is not |
|---|---|
| A record of what a student has been tested on, with score and date | An accredited certification |
| An explainable, deterministic match score | An AI that ranks people |
| A way to get invited to a company's test | An automated hiring decision |
| Original, focused content for junior IT roles | A replacement for university courses |
| Unproctored, honestly labeled | Surveillance or facial proctoring |

---

## 5. MVP scope

### 5.1 Keep, label, cut

| Keep (demo-critical) | Ship, clearly labeled as limited | Cut (P1) |
|---|---|---|
| Registration, sessions, roles, org approval, org isolation | Code editor without execution | Code execution and Judge0 |
| Profile and private PDF CV | SQL as output-prediction theory questions | Level 3 tests |
| Role templates and target-role gap | Seeded demo companies, jobs and students | Question pools and random draws |
| 7 tracks; real depth in Programming, SQL, DSA | Seeded demo attempts (graded by the real grader) | Cloud deployment, AI, email, chat, mentoring |
| Timed server-graded tests → tested level → match | | Manual rubric grading UI |
| Apply once per job, applicant review, company test invitations, status timeline | | Analytics and rich admin |

### 5.2 Content plan

Practice questions and test questions are **separate banks**. Practice shows explanations; test questions never reveal answers.

| Content | Minimum for the demo | Target |
|---|---|---|
| Tracks / lessons | 7 tracks, 1 lesson each; 2 for SQL | 7 tracks, 2 lessons each |
| Practice MCQs (with explanations) | 21 (3 per track) | 21 |
| L1 tests (5 questions, 10 min, pass 60% = 3/5) | Programming, SQL, DSA | All 7 skills |
| L2 tests (6 questions, 15 min, pass 65% = 4/6) | Programming, SQL | Programming, SQL, DSA |
| Coding prompts (non-executing, sample input/output) | 3 | 5 |
| **Total MCQs** | **48** | **74** |

At about 4 minutes per well-written question, the minimum is about 3 hours of writing and the target about 5 hours. Start at hour 2, split across two people.

### 5.3 Role templates (seed)

| Template | Required | Preferred |
|---|---|---|
| Junior Backend Developer | Programming L2, SQL L2, Backend design L1 | DSA L1 |
| Software Engineer Intern | Programming L1, DSA L1 | SQL L1 |
| Data and SQL Intern | SQL L2 | Programming L1, AI/ML theory L1 |

---

## 6. Proposed design changes

### Product

**D1 — Role templates and a target role.**
Add `role_templates` and `role_template_skills`. Students may set one target role; the dashboard shows the gap against it. Recruiters start a job from a template; the job copies the template's skills and can then be edited.
*Why:* fills the missing "target role" step, speeds up job creation, and keeps job requirements testable.
*Cost:* 2 tables, 1 column, 3 endpoints, 1 dashboard widget.

**D2 — The skill catalog is exactly the 7 testable skills.**
Jobs and students reference only `programming`, `dsa`, `sql`, `networking`, `os`, `ai-ml`, `backend`. Free-form skill tags (Git, Java, React) are P1 and would be self-declared only.
*Why:* a job that requires an untestable skill caps every student's match forever and has no track to recommend. v1.0's own example (Java, Git) hits this.
*Cost:* none; it removes work.

**D3 — Two-level ladder; tested level is the highest level passed.**
Seed L1 for all 7 skills and L2 for Programming, SQL and DSA. A student may take L2 directly; passing L2 implies L1. L3 is P1.
*Why:* 3 questions per track cannot support three levels. Depth on the core skills makes the demo believable.

**D4 — Retake cooldown and shuffled order.**
Platform tests: one open attempt per student and test, and starting again while one is open resumes it; 24 hours between submitted attempts (`retake_cooldown_hours`, frozen at publish); question order shuffled per attempt; the best passing result counts and evidence never decreases after a later failed attempt. Company tests keep one attempt per invitation.
*Why:* without it, a small bank turns into a memorization exercise.
*Cost:* 1 column on `assessments`, 1 column and 1 partial unique index on `attempts`, 1 error code.

**D5 — "Tested" in the UI.**
Badges read `SQL · L2 · Tested · 83% · 1 Dec 2026`. API and code keep the name `verified`.
*Why:* honest wording; the date shows how recent the evidence is.

**D6 — Evidence-first applicant list.**
The recruiter's applicant list sorts by match score at apply time, company test score, or recency. CGPA and university appear only in the applicant detail view and are never sort or filter keys.
*Why:* matches the "no CGPA or prestige in matching" rule and is the product's main claim. A fully blind first screen that also hides names is listed as an open question.

### Platform

**D7 — Code judge disabled for the MVP.**
`JUDGE_ENABLED=false` and `DisabledJudgeAdapter` is the only adapter. Practice coding tasks show the editor and sample input and output, labeled "Not auto-graded". In company tests, coding answers are stored and shown to the recruiter as "Needs manual review", and excluded from the automatic score. Coding never produces skill evidence. Judge0 stays P1 behind `JudgePort` once isolated infrastructure is verified.
*Why:* isolating untrusted code on separate infrastructure is the biggest time risk in the plan, and the docs already allow this fallback.

**D8 — SQL as labeled theory.**
SQL questions are output-prediction and concept MCQs, labeled "Theory". No SQL is executed.

**D9 — Admin bootstrap.**
At startup, if no `ADMIN` user exists and both `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` are set, create one admin. Log only that an admin was created, never the password. Placeholders go in `.env.example`.
*Why:* self-registration as admin is forbidden, organizations need admin approval, and nothing creates the first admin today.

**D10 — Tested level derived only from `skill_evidence`.**
`student_skills` keeps the declared level only. The tested level is `max(level)` from `skill_evidence` for that student and skill, served by `EvidenceService`.
*Why:* two stored copies of the same fact drift apart; one source of truth removes a multi-table write.

### Engineering

**D11 — Module dependency direction and in-process events.** See §7.4. Cross-module status changes that would create cycles use synchronous Spring application events inside the same transaction. No message broker.

**D12 — Catalog content separate from demo data.**
Product content (skills, tracks, lessons, role templates, platform question bank, platform tests) lives in `backend/src/main/resources/content/` as JSON and Markdown. A `ContentLoader` inserts missing items by slug at startup in every profile. Published items are never mutated; changed content gets a new slug. Demo data (fictional companies, recruiters, students, jobs, synthetic CV, seeded attempts) lives in `resources/demo/` and loads only with the `demo` profile and `DEMO_SEED_ENABLED=true`.
*Alternative considered:* Flyway repeatable migrations for content. Rejected because JSON and Markdown are faster to write and review than SQL inserts.

**D13 — Contract and test tooling.**
- `springdoc-openapi` generates the OpenAPI document from code; `openapi-typescript` generates frontend types, so the four lanes cannot drift apart.
- Testcontainers runs integration tests against real PostgreSQL, as `AGENTS.md` asks.
- An injectable `java.time.Clock` makes deadline and cooldown tests deterministic.
- `.nvmrc` pins Node 24 to match CI.
- Optional: shadcn/ui for Tailwind components; ArchUnit for one test that enforces §7.4.

---

## 7. Architecture

### 7.1 Principles

1. One deployable API, one PostgreSQL database, one Flyway history.
2. The browser sees one origin; the API and database are never published.
3. Deny by default. Authorization is checked in services, not only on URLs.
4. The server owns time, scores, roles, ownership and deadlines; the client owns none of them.
5. Deterministic and explainable: no AI in scoring, matching or ranking.
6. Untrusted code never runs inside the application's trust boundary.

### 7.2 Stack

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript (strict), Vite 7, Tailwind 4, React Router 7, TanStack Query 5, Monaco (lazy-loaded) |
| Backend | Java 21, Spring Boot 3.5 (Web, Security, Validation, Data JPA, Actuator) |
| Database | PostgreSQL 17, Flyway, `ddl-auto: validate` |
| Auth | Server-side HTTP session, BCrypt, CSRF token on mutations |
| Files | Private volume behind `StoragePort` |
| Tests | JUnit 5, MockMvc, Testcontainers, Vitest, Playwright |
| Runtime | Docker Compose: Nginx gateway, API, PostgreSQL |

**Alternatives considered.** NestJS with Prisma is the only serious alternative, and only if the team is far more fluent in TypeScript than Java. FastAPI is weaker on typing and access-control structure. Go and Rust are slower to build CRUD and authorization in 48 hours; Rust's memory safety does not sandbox untrusted code. Phase 0 already works on Spring, so switching costs hours for no product gain.

### 7.3 System context and deployment

```mermaid
flowchart LR
  S[Student] --> GW
  RC[Recruiter] --> GW
  AD[Admin] --> GW
  subgraph host["Local Docker Compose host"]
    GW["Nginx gateway<br/>React static files and API proxy"] --> API["Spring Boot API<br/>modular monolith"]
    API --> DB[("PostgreSQL 17")]
    API --> CV[("Private CV volume")]
  end
  API -.->|"disabled in MVP"| JG["Judge0 CE<br/>separate isolated host"]
```

| Component | Network | Exposure | Persistence |
|---|---|---|---|
| `gateway` (Nginx) | `web` | `127.0.0.1:${APP_PORT}` only | none |
| `api` (Spring Boot) | `web`, `data` | not published | `cv-data` volume |
| `db` (PostgreSQL) | `data` (internal) | not published | `postgres-data` volume |
| Judge0 (P1) | separate host | never public | none |

The gateway serves the built React app, forwards `/api/*` and the exact `/actuator/health` path, blocks the rest of `/actuator/`, and sets `nosniff`. In development, Vite proxies the same paths to port 8080.

### 7.4 Backend modules

All modules depend on `common`. Other modules may call only a module's public services, never its repositories or entities.

```mermaid
flowchart TD
  identity --> organization
  identity --> profile
  profile --> learning
  practice --> learning
  judge --> practice
  assessment --> practice
  assessment --> learning
  assessment --> organization
  assessment --> judge
  matching --> learning
  matching --> assessment
  matching --> profile
  recruitment --> organization
  recruitment --> profile
  recruitment --> assessment
  recruitment --> matching
  admin --> organization
```

*Arrow means "depends on". The graph has no cycles.*

| Module | Owns tables | Public services | Notes |
|---|---|---|---|
| `common` | `audit_events` | `ApiError`, `GlobalExceptionHandler`, `PageResponse`, `CurrentUser`, `AuditService`, `Clock`, request-ID filter | Audit lives here so every module can write it without a cycle |
| `identity` | `users` | `AuthService`, `AdminBootstrap` | Student registration creates an empty profile; recruiter registration creates a pending organization in the same transaction |
| `organization` | `organizations`, `org_members` | `OrgAuthorizationService.requireApprovedMember(orgId)`, `OrganizationService` | Every org-scoped service method starts with the membership check |
| `profile` | `student_profiles`, `cv_files`, `student_skills` | `ProfileService`, `CvService`, `StoragePort` | Declared skills only (D10); target role (D1) |
| `learning` | `skills`, `tracks`, `modules`, `lessons`, `lesson_progress`, `role_templates`, `role_template_skills` | `CatalogService`, `ProgressService`, `ContentLoader` | Owns the skill catalog |
| `practice` | `questions`, `question_options`, `coding_cases` | `QuestionBankService`, `PracticeService` | Question versions are immutable rows |
| `judge` | `submissions`, `judge_jobs` | `JudgePort`, `DisabledJudgeAdapter` | Off in MVP (D7) |
| `assessment` | `assessments`, `assessment_questions`, `assessment_invitations`, `attempts`, `answers`, `skill_evidence` | `AttemptService`, `GradingService`, `EvidenceService`, `InvitationService` | Publishes `CompanyAttemptGraded` |
| `matching` | none | `MatchCalculator` (pure), `GapService`, `RecommendationService` | No dependency on `recruitment`, which avoids a cycle |
| `recruitment` | `jobs`, `job_skills`, `applications`, `application_events` | `JobService`, `ApplicationService`, `RecruitmentInvitationService` | Hosts `GET /jobs/{id}/match`; listens for `CompanyAttemptGraded` |
| `admin` | none | `OrganizationApprovalService` | Approve or suspend organizations |

**Breaking cycles with events.** When a recruiter invites applicants, `recruitment` calls `assessment.InvitationService` and moves the applications to `INVITED` in one transaction. When a company attempt is graded, `assessment` publishes `CompanyAttemptGraded(applicationId, percent)`. A synchronous `@EventListener` in `recruitment` moves the application to `ASSESSED` inside the same transaction. `assessment` never imports `recruitment`.

### 7.5 Data model

All IDs are UUIDs; timestamps are `timestamptz` in UTC; every foreign key has an explicit delete rule (no destructive cascades from users, jobs or applications).

```mermaid
erDiagram
  USERS ||--o| STUDENT_PROFILES : "has"
  USERS ||--o{ ORG_MEMBERS : "is"
  ORGANIZATIONS ||--o{ ORG_MEMBERS : "has"
  STUDENT_PROFILES ||--o{ CV_FILES : "uploads"
  STUDENT_PROFILES ||--o{ STUDENT_SKILLS : "declares"
  ROLE_TEMPLATES |o--o{ STUDENT_PROFILES : "targeted by"
  ROLE_TEMPLATES ||--o{ ROLE_TEMPLATE_SKILLS : "requires"
  SKILLS ||--o{ ROLE_TEMPLATE_SKILLS : "in"
  SKILLS ||--o{ STUDENT_SKILLS : "in"
  SKILLS ||--|| TRACKS : "taught by"
  TRACKS ||--o{ MODULES : "contains"
  MODULES ||--o{ LESSONS : "contains"
  LESSONS ||--o{ LESSON_PROGRESS : "tracked by"
  SKILLS ||--o{ QUESTIONS : "tests"
  QUESTIONS ||--o{ QUESTION_OPTIONS : "offers"
  QUESTIONS ||--o{ CODING_CASES : "checks"
  ORGANIZATIONS |o--o{ ASSESSMENTS : "owns company tests"
  ASSESSMENTS ||--o{ ASSESSMENT_QUESTIONS : "freezes"
  QUESTIONS ||--o{ ASSESSMENT_QUESTIONS : "used in"
  ASSESSMENTS ||--o{ ASSESSMENT_INVITATIONS : "sends"
  ASSESSMENTS ||--o{ ATTEMPTS : "taken as"
  ATTEMPTS ||--o{ ANSWERS : "records"
  ATTEMPTS ||--o{ SKILL_EVIDENCE : "produces"
  ORGANIZATIONS ||--o{ JOBS : "posts"
  JOBS ||--o{ JOB_SKILLS : "requires"
  SKILLS ||--o{ JOB_SKILLS : "in"
  JOBS ||--o{ APPLICATIONS : "receives"
  CV_FILES ||--o{ APPLICATIONS : "snapshotted in"
  APPLICATIONS ||--o{ APPLICATION_EVENTS : "history"
  APPLICATIONS |o--o{ ASSESSMENT_INVITATIONS : "leads to"
  SUBMISSIONS ||--o| JUDGE_JOBS : "queued as"
```

**Changes to the v1.0 tables:**

| Table | Change | Decision |
|---|---|---|
| `role_templates` | **New:** `id`, `slug` unique, `title`, `description`, `published` | D1 |
| `role_template_skills` | **New:** `role_template_id`, `skill_id`, `required` bool, `min_level` 1–3; PK on the pair | D1 |
| `student_profiles` | **Add** `target_role_id` nullable FK | D1 |
| `jobs` | **Add** `role_template_id` nullable FK (where the job started; `job_skills` stay the job's own) | D1 |
| `skills` | Seeded with exactly 7 rows | D2 |
| `student_skills` | **Remove** `verified_level`, `evidence_at`; declared level only | D10 |
| `assessments` | **Add** `retake_cooldown_hours` int not null, frozen at publish; check `level between 1 and 3` | D4 |
| `attempts` | **Add** `question_order` (jsonb); partial unique index on `(student_id, assessment_id) where state = 'STARTED'` | D4 |
| `answers` | **Add** `needs_manual_review` bool; `score` nullable when true | D7 |
| `applications` | **Add** `match_score_at_apply` int nullable (null when no requirements) | D6 |
| `users` | **Add** `is_demo` bool not null default false | D12 |
| `skill_evidence` | **Add** index on `(student_id, skill_id, level desc)` | D10 |

Constraints and indexes from v1.0 §9 remain, including `unique(job_id, student_id)` on `applications` and `unique(assessment_id, student_id)` on `assessment_invitations`.

**Proposed migration split** (no migration exists yet):

| File | Contents |
|---|---|
| `V1__identity_organizations_profiles.sql` | `users`, `organizations`, `org_members`, `student_profiles`, `cv_files`, `audit_events` |
| `V2__catalog_learning.sql` | `skills`, `tracks`, `modules`, `lessons`, `lesson_progress`, `role_templates`, `role_template_skills`, `student_skills`, FK from `student_profiles.target_role_id` |
| `V3__questions_assessments_evidence.sql` | `questions`, `question_options`, `coding_cases`, `assessments`, `assessment_questions`, `attempts`, `answers`, `skill_evidence` |
| `V4__jobs_applications.sql` | `jobs`, `job_skills`, `applications`, `application_events`, `assessment_invitations` |
| `V5__judge.sql` | `submissions`, `judge_jobs` (tables exist; adapter disabled) |

### 7.6 Key flows

**Platform test → tested level → match update**

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant UI as React
  participant AS as AttemptService
  participant GS as GradingService
  participant ES as EvidenceService
  participant DB as PostgreSQL
  S->>UI: Start SQL L2 test
  UI->>AS: POST /assessments/{id}/attempts
  AS->>DB: Resume an open attempt if one exists, else check cooldown
  AS->>DB: Insert attempt with server deadline and shuffled order
  AS-->>UI: 201 with deadlineAt, serverNow, questions without answer keys
  loop Autosave each answer
    UI->>AS: PUT /attempts/{id}/answers/{questionId}
    AS->>DB: Upsert answer, reject after deadline
  end
  UI->>AS: POST /attempts/{id}/submit
  AS->>GS: Grade against frozen question versions
  GS-->>AS: earned, possible, percent, passed
  AS->>ES: Record evidence if passed
  AS->>DB: Commit in one transaction
  AS-->>UI: 200 with percent, passed, tested level
```

**Apply to a job**

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant AP as ApplicationService
  participant MC as MatchCalculator
  participant ES as EvidenceService
  participant DB as PostgreSQL
  S->>AP: POST /jobs/{id}/applications with cvFileId
  AP->>DB: Job is PUBLISHED, org APPROVED, deadline in the future
  AP->>DB: CV belongs to this student
  AP->>ES: Tested levels for this student
  AP->>MC: Score job requirements against tested levels
  AP->>DB: Insert application with requirement snapshot, CV reference, match score, and APPLIED event
  Note over AP,DB: unique job and student gives 409 DUPLICATE_APPLICATION
  AP-->>S: 201 with status APPLIED
```

**Company test invitation → result → application status**

```mermaid
sequenceDiagram
  autonumber
  actor R as Recruiter
  actor S as Student
  participant RI as RecruitmentInvitationService
  participant OA as OrgAuthorizationService
  participant IS as InvitationService
  participant AS as AttemptService
  participant AL as Recruitment event listener
  R->>RI: POST /organizations/{orgId}/assessments/{testId}/invitations
  RI->>OA: requireApprovedMember(orgId)
  RI->>IS: Create invitations for a PUBLISHED test owned by orgId
  RI->>RI: Move applications APPLIED to INVITED and record events
  S->>AS: Start the invited attempt (one per invitation)
  S->>AS: Submit
  AS->>AL: CompanyAttemptGraded(applicationId, percent)
  AL->>AL: Move application INVITED to ASSESSED in the same transaction
  R->>RI: GET results (members of orgId only)
```

**Application status**

```mermaid
stateDiagram-v2
  [*] --> APPLIED
  APPLIED --> INVITED: recruiter invites to test
  INVITED --> ASSESSED: company attempt graded
  APPLIED --> SHORTLISTED
  ASSESSED --> SHORTLISTED
  APPLIED --> REJECTED
  INVITED --> REJECTED
  ASSESSED --> REJECTED
  SHORTLISTED --> REJECTED
  SHORTLISTED --> OFFERED
  APPLIED --> WITHDRAWN: student
  INVITED --> WITHDRAWN: student
  ASSESSED --> WITHDRAWN: student
  SHORTLISTED --> WITHDRAWN: student
  OFFERED --> [*]
  REJECTED --> [*]
  WITHDRAWN --> [*]
```

Every transition writes an `application_events` row with actor and time. Any transition not drawn returns `409 INVALID_TRANSITION`.

**Attempt**

```mermaid
stateDiagram-v2
  [*] --> STARTED: server sets deadline
  STARTED --> SUBMITTED: submit before deadline
  STARTED --> EXPIRED: deadline passed
  SUBMITTED --> GRADED: same transaction
  EXPIRED --> GRADED: saved answers graded
  GRADED --> [*]
```

Assessments move `DRAFT → PUBLISHED → CLOSED`. Publishing freezes question versions, points, duration, pass percent, level and retake cooldown.

### 7.7 Assessment engine rules

- **Start.** `deadline_at = now + duration` using the server `Clock`. The response includes `serverNow` so the client can correct its countdown for clock skew. Test durations are capped at 90 minutes.
- **Save.** `PUT` one answer at a time, upserted. Options must belong to the question. Saves after the deadline (with a 5-second network grace) return `409 ATTEMPT_EXPIRED`.
- **Submit.** Idempotent: a repeated submit returns the existing result with `200`. The attempt row is locked (`SELECT … FOR UPDATE`) during submit.
- **Expiry.** Finalized lazily on any access after the deadline, plus a `@Scheduled` sweep every 60 seconds so recruiters see results for abandoned attempts.
- **Grading.** A pure function over frozen questions and saved answers. MCQ: full points if the chosen option matches the key, else 0. Coding with the judge disabled: `needs_manual_review`, excluded from `possible`. Pass check uses integers to avoid rounding errors: `earned × 100 ≥ pass_percent × possible`. Each result stores `grader_version`.
- **Evidence.** A passed platform test inserts `skill_evidence(student, skill, attempt, level, score)`. Company tests never produce evidence.
- **Retakes.** Blocked for `retake_cooldown_hours` after the last submitted attempt; `409 RETAKE_COOLDOWN` includes `retryAt`.
- **Secrecy.** Candidate-facing DTOs are separate types from author-facing DTOs and contain no answer keys, correct flags, hidden cases or expected outputs. A test serializes every candidate payload and asserts those fields are absent.

### 7.8 Matching and gap

For each required or preferred skill: `contribution = min(tested / required_level, 1)`, weight 2 for required and 1 for preferred.
`match = round_half_up(100 × Σ(weight × contribution) / Σ weight)`, computed with `BigDecimal`. No requirements means "match unavailable", never 100%.

**Worked example (the demo job).** Backend Intern requires Programming L2 and SQL L2, and prefers DSA L1.

| Student state | Programming | SQL | DSA | Match |
|---|---|---|---|---|
| Before the demo | 2 → 1.0 | 1 → 0.5 | 0 → 0 | (2 + 1 + 0) / 5 = **60%** |
| After passing SQL L2 | 1.0 | 2 → 1.0 | 0 | (2 + 2 + 0) / 5 = **80%** |
| After passing DSA L1 | 1.0 | 1.0 | 1 → 1.0 | 5 / 5 = **100%** |

The breakdown lists, per skill: tested level, required level, status (`MET`, `PARTIAL`, `MISSING`), evidence date, and a link to the skill's track. The same calculator powers the target-role gap (D1). Inputs never include age, gender, university, CGPA or declared skills; declared skills are shown separately.

### 7.9 Security

| Concern | Rule |
|---|---|
| Session | `JSESSIONID` HttpOnly, `SameSite=Lax`, `Secure` under HTTPS; session ID rotated at login; logout invalidates. Idle timeout **2 hours**, longer than the longest test. |
| CSRF | Token stored in the session. `GET /auth/csrf` returns `{headerName, token}`; the client keeps it in memory and sends it on every mutation. Re-fetch after login and logout, because the token rotates. |
| Passwords | BCrypt (cost benchmarked, 10–12); minimum 10 characters; generic login error. |
| Rate limits | In-memory per IP and email (single instance, no Redis): login 5/min, CV upload 10/hour, test starts 10/hour. |
| URL rules | **Public:** `GET /actuator/health`; `GET /auth/csrf`, `POST /auth/register/*`, `POST /auth/login`; `GET` on `/jobs`, `/jobs/{id}`, `/tracks/**`, `/lessons/{id}`, `/skills`, `/roles`. **Signed in:** `POST /auth/logout`, `GET /auth/me`, `GET /cvs/{id}` (owner or authorized recruiter, checked in the service). **STUDENT:** `/students/me/**`, `PUT /lessons/{id}/progress`, `/practice/**`, `/assessments/**`, `/attempts/**`, `/submissions/**`, `GET /jobs/{id}/match`, `POST /jobs/{id}/applications`, `/applications/{id}/withdraw`. **RECRUITER:** `/organizations/**`. **ADMIN:** `/admin/**`. Everything else denied. |
| Service rules | Every org-scoped method calls `requireApprovedMember(orgId)`. Not a member of `orgId` → 403. Resource not in that org or not owned by the caller → 404. A recruiter whose org is pending can sign in and see onboarding status only (`403 ORG_NOT_APPROVED` elsewhere). |
| CV files | PDF only: `%PDF-` signature, declared type and ≤ 5 MB. Random UUID storage key, SHA-256 recorded. Download allowed for the owning student, or a member of an org that received an application referencing that exact CV. `Content-Disposition: attachment`, `nosniff`, `Cache-Control: no-store`. Admins have no CV access by default. |
| Audit | Org approval, job publish, test publish, invitations and application status changes write `audit_events`. |
| Logs | Request ID on every log line and error response. Never log passwords, CV contents, answers or answer keys. |
| Headers (Phase 5) | Add `Referrer-Policy: same-origin`, `frame-ancestors 'none'`, and a CSP that allows Monaco's `blob:` workers. |

### 7.10 API

Conventions from v1.0 §10 stand: prefix `/api/v1`, DTOs only, errors as `{code, message, fieldErrors, requestId}`, lists as `{items, page, size, total}` (default 20, max 100). The v1.0 endpoint list stands, with these additions and clarifications:

| Method and path | Who | Purpose | Decision |
|---|---|---|---|
| `GET /roles` | public | Role templates with required skills | D1 |
| `PUT /students/me/target-role` | STUDENT | Set or clear the target role | D1 |
| `GET /students/me/gap` | STUDENT | Gap against the target role, with track links | D1 |
| `GET /students/me/skills` | STUDENT | Declared and tested skills with score and date | D5, D10 |
| `GET /auth/me` | signed in | Adds `organizations: [{id, name, status, memberRole}]` | clarification |
| `POST /assessments/{id}/attempts` | STUDENT | Adds `409 RETAKE_COOLDOWN` with `retryAt` | D4 |
| `GET /organizations/{orgId}/jobs/{jobId}/applications` | RECRUITER | `sort` is `match`, `testScore` or `recent`; no CGPA or university sort | D6 |
| `GET /organizations/{orgId}/applications/{applicationId}` | RECRUITER | Applicant detail: profile, CV link, match breakdown, test results, history | D6 |
| `PATCH /organizations/{orgId}/applications/{applicationId}/status` | RECRUITER | Renames v1.0's ambiguous `{id}/applications/{id}` | clarification |
| `POST /organizations/{orgId}/assessments/{testId}/invitations` | RECRUITER | Body `{applicationIds, expiresAt}`; also moves applications to `INVITED` | D11 |

**Error codes:** `VALIDATION_FAILED` (400), `UNAUTHENTICATED` (401), `FORBIDDEN` and `ORG_NOT_APPROVED` (403), `NOT_FOUND` (404), `DUPLICATE_APPLICATION`, `DEADLINE_PASSED`, `INVALID_TRANSITION`, `RETAKE_COOLDOWN`, `ATTEMPT_EXPIRED`, `STALE_VERSION` (409), `RATE_LIMITED` (429), `JUDGE_DISABLED` (503).

### 7.11 Frontend

| Route | Access | Screen |
|---|---|---|
| `/` | public | Landing |
| `/login`, `/register/student`, `/register/recruiter` | public | Sign in and registration |
| `/jobs`, `/jobs/:jobId` | public; match shown to students | Job search and detail with match breakdown |
| `/tracks`, `/tracks/:trackId`, `/lessons/:lessonId` | public read; progress for students | Learning |
| `/app` | STUDENT | Dashboard: target-role gap, next lesson, recommended jobs |
| `/app/profile` | STUDENT | Profile, CV, declared skills, target role |
| `/app/skills` | STUDENT | Tested skills and available tests |
| `/app/practice/:questionId` | STUDENT | Practice (Monaco lazy-loaded for coding) |
| `/app/attempts/:attemptId` | STUDENT | Test runner and result |
| `/app/applications` | STUDENT | Applications, timeline and invitations |
| `/org` | RECRUITER | Org dashboard, or onboarding status while pending |
| `/org/jobs`, `/org/jobs/new`, `/org/jobs/:jobId` | RECRUITER | Job editor (from template) and applicants |
| `/org/applications/:applicationId` | RECRUITER | Applicant detail |
| `/org/assessments`, `/org/assessments/:testId` | RECRUITER | Test builder, invitations, results |
| `/admin/organizations` | ADMIN | Organization approvals |

- **Shell.** A `useMe()` query (`['auth', 'me']`) drives a `RequireRole` guard and three layouts: public, student, recruiter/admin.
- **API client.** One `apiFetch` on the same origin with `credentials: 'same-origin'`; attaches the CSRF header to mutations; parses `ApiError`; types generated from OpenAPI (D13). Nothing is stored in `localStorage` except UI preferences.
- **Data.** TanStack Query with key factories per feature (for example `jobKeys.list(filters)`); mutations invalidate the affected keys.
- **Forms.** Server `fieldErrors` map onto fields.
- **Test runner.** Countdown from server `deadlineAt` corrected by the `serverNow` offset; debounced autosave; warning before leaving the page; read-only after expiry.
- **Shared components.** Button, Badge (including `Tested` and `Demo`), Table, Dialog, EmptyState, ErrorState, Skeleton, FormField, Pagination, MatchBreakdown. Light and dark themes, keyboard-accessible.

### 7.12 Content, seed and demo data

- **Catalog content** (D12): loaded in every environment; insert-if-missing by slug; never mutates published items.
- **Admin bootstrap** (D9): independent of demo data.
- **Demo data:** only with the `demo` profile and `DEMO_SEED_ENABLED=true`; idempotent. Names start with "Demo"; users have `is_demo = true` and show a **Demo** badge. Seeded attempts go through the real `AttemptService` and `GradingService` with scripted answers. Scores are computed by the real grader, never inserted directly. The CV is a synthetic PDF.

### 7.13 Testing

| Layer | Tool | Must cover |
|---|---|---|
| Unit | JUnit 5 | `MatchCalculator` (60% example, cap at 1, no requirements → unavailable); `GradingService` (pass boundary, coding excluded); application transition table; deadline and cooldown with a fixed `Clock` |
| Web and security | MockMvc | 401 and 403 per role; missing CSRF → 403; cross-org → 403 or 404; answer-key fields absent from candidate payloads; CV access matrix |
| Integration | Testcontainers PostgreSQL | Flyway migrate and validate; concurrent duplicate apply → one succeeds; idempotent submit; evidence → match |
| Frontend unit | Vitest | API error mapping; timer offset; match breakdown rendering |
| End-to-end | Playwright on Compose | The §8 demo path, extended each phase |

A test that cannot run is reported as not run, with the reason, never as passing.

### 7.14 Configuration

| Key | Status | Purpose |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | exists | Database |
| `APP_PORT`, `APP_PROFILE` | exists | Gateway port, Spring profile |
| `CV_STORAGE_PATH`, `MAX_CV_BYTES` | exists | CV storage |
| `JUDGE_ENABLED`, `JUDGE_BASE_URL`, `JUDGE_API_TOKEN` | exists | Judge (stays `false`) |
| `DEMO_SEED_ENABLED` | exists | Demo data |
| `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` | **new** | First admin (D9) |
| `SESSION_TIMEOUT` | **new** | Default `2h` |

---

## 8. Demo script (5 minutes)

All accounts, companies and attempts are demo data and labeled as such on screen.

| Time | Who | What the audience sees |
|---|---|---|
| 0:00–0:40 | Presenter | The problem (proxies instead of skills; students can't see the gap) and the tagline |
| 0:40–1:30 | Student | Sets target role **Junior Backend Developer**; dashboard gap shows SQL L1 of L2 and DSA missing. Job "Backend Intern" shows **60%** with a per-skill breakdown |
| 1:30–2:20 | Student | Opens the linked SQL lesson, takes the **SQL L2** test (6 questions), passes. Badge: `SQL · L2 · Tested · 83%`. Match rises to **80%**; DSA still links to its track |
| 2:20–2:50 | Student | Applies with the synthetic CV |
| 2:50–3:50 | Recruiter | Applicants ranked by evidence; opens the detail view; invites to a timed company test; opens a pre-completed attempt from a second demo student (labeled); shortlists |
| 3:50–4:20 | Both | Student sees **SHORTLISTED**. A recruiter from another company is denied access to this applicant |
| 4:20–5:00 | Presenter | Architecture; honest limits (judge off by design, evidence not certification); pilot metrics and roadmap |

Fallbacks: recorded run, screenshots, and a `pg_dump` of the rehearsed dataset.

---

## 9. Build plan adjustments

The phases and gates in the build plan stay. Additions:

| Phase | Hours | Added by this proposal |
|---|---:|---|
| 1 | 2–8 | Admin bootstrap (D9); `/auth/me` memberships; session timeout; `Clock` bean; Testcontainers base test |
| 1–4 | 2–32 | **Content lane:** write lessons and questions in `resources/content/` (minimum set by hour 16) |
| 2 | 8–16 | Role templates and `ContentLoader` (D1, D12); job editor from template |
| 3 | 16–24 | Retake cooldown and shuffle (D4); level = highest pass (D3, D10); gap endpoint; `match_score_at_apply` |
| 4 | 24–32 | Invitation orchestration and `CompanyAttemptGraded` (D11); coding answers marked for manual review (D7) |
| 5 | 32–40 | Evidence-first applicant list (D6); "Tested" wording (D5); security headers |
| 6 | 40–46 | Demo seed through the real grader; rehearse §8 |

---

## 10. Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Spring session and CSRF setup for the SPA takes longer than planned | Medium | High | Do it first in Phase 1; cover with MockMvc tests before any feature |
| Content writing is underestimated | High | Medium | Minimum set defined (§5.2); separate lane from hour 2 |
| Scope creep into P1 features | High | High | Decision list in §11; cut order in the build plan |
| Judge isolation cannot be verified | High | Medium | D7: off by design, disclosed in the demo |
| Late integration | Medium | High | Integrate every 4–6 hours; Playwright demo path grows each phase |
| Market claims stated as fact | Medium | Medium | Present H1–H4 as hypotheses |
| Retake gaming on a small bank | Medium | Medium | D4 now; question pools in P1 |
| Demo machine problems (Docker, Node version) | Medium | High | `.nvmrc`; clean-clone rehearsal; `pg_dump`; recorded fallback |

**Pilot metrics** (to measure after the hackathon, never claimed as results): share of students who pass a test for a skill after seeing it as a gap; share of applicants invited to a company test; recruiter time from job published to shortlist.

---

## 11. Decisions requested

| ID | Decision | Recommendation | Verdict |
|---|---|---|---|
| D1 | Role templates and a target role | Accept | |
| D2 | Skill catalog limited to the 7 testable skills | Accept | |
| D3 | L1 for all skills, L2 for 3 core skills, level = highest pass | Accept | |
| D4 | 24-hour retake cooldown, shuffled order, best pass counts | Accept | |
| D5 | "Tested" wording in the UI | Accept | |
| D6 | Evidence-first applicant list | Accept | |
| D7 | Code judge disabled for the MVP | Accept | |
| D8 | SQL as labeled theory | Accept | |
| D9 | Admin bootstrap from environment | Accept | |
| D10 | Tested level derived only from `skill_evidence` | Accept | |
| D11 | Module dependency direction and in-process events | Accept | |
| D12 | Catalog content loader separate from demo data | Accept | |
| D13 | springdoc, openapi-typescript, Testcontainers, `Clock`, `.nvmrc` | Accept; shadcn/ui and ArchUnit optional | |

## 12. Open questions

1. Where are the official hackathon statement and judging criteria? They may change §2 and §8.
2. Who owns lanes A–D, and who writes content?
3. Does anyone have a separate machine or VM for Judge0? If so, revisit D7 only after the Phase 4 gate.
4. Should the first applicant screen hide names as well as CGPA and university (fully blind screening)?
5. Are the three role templates in §5.3 the right ones?

## Glossary

| Term | Meaning |
|---|---|
| Tested level | Highest level a student has passed on a platform test for a skill (stored as `verified` in code) |
| Evidence | A `skill_evidence` row: student, skill, level, score, attempt, date |
| Platform test | A CampusBridge test that can produce evidence |
| Company test | An organization's private test; results go only to the candidate and that organization; never produces evidence |
| Match score | Deterministic 0–100 score of tested levels against a job's requirements |
| Gap | Per-skill difference between tested and required levels, with a link to the track |
| Role template | Predefined set of skill requirements for a common junior role |
