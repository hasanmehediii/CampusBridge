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
| Practice | MCQs with explanations; coding prompts with samples | Executed coding, more languages |
| Assessment | Timed theory tests, server grading, verified evidence, company tests | Question pools, manual rubric grading |
| Recruitment | Job CRUD, filters, explained match, apply, applicant review | Notifications, interviews, exports |
| Admin | Organization approval | Moderation, analytics |

P1 also covers AI features, email, chat, gamification, video, proctoring and rich admin. None of them start until P0 works.

## 2. System

One Java 21 Spring Boot **modular monolith** and one PostgreSQL database. There are no microservices, brokers or caches, which keeps transactions and local startup simple. The React app and the API share one origin through an Nginx gateway. The code judge would be a separate trust boundary on separate infrastructure. It is disabled (§8).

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
  T -. disabled .-> J[Isolated Judge0 host]
```

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript (strict), Vite 7, Tailwind 4, React Router 7, TanStack Query 5, react-markdown; Monaco lazy-loaded (planned) |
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

## 4. Data model

Flyway is the schema source of truth (`ddl-auto` is `validate`). An applied migration is never edited; changes go in the next number.

| Migration | Owner | Tables |
| --- | --- | --- |
| V1 identity, organization, profile | Akram | `users` (with `display_name`), `organizations`, `org_members`, `skills`, `student_profiles`, `student_skills` (declared and verified level 0–3, `evidence_at`), `cv_files`, `audit_events` |
| V2 learning, questions, progress | Sojib | `tracks`, `modules`, `lessons`, `lesson_progress`, `questions` (`purpose` PRACTICE/ASSESSMENT, `explanation_md`, private `answer_key_json`), `question_options`, `coding_cases` (`hidden`, `weight`) |
| V3 assessments, evidence | Sojib | `assessments` (PLATFORM or COMPANY, frozen once published), `assessment_questions`, `assessment_invitations`, `attempts` (one open attempt per student and test), `answers`, `skill_evidence` (one row per passed platform attempt) |
| V4 jobs, applications | Mim | `jobs`, `job_skills`, `applications` (jsonb requirement snapshot, unique job/student), `application_events` |
| V5 judge **(planned)** | Sojib | `submissions`, `judge_jobs` (lease, retries, state) |

**Ordering notes:**
- V4 was applied before V3, so Flyway runs with `out-of-order: true`: a database created in between applies V3 after V4. V3 does not reference `applications`; `assessment_invitations.application_id` stays a plain nullable UUID until V5 or later adds its foreign key.
- A database created before V2 existed needs `down -v` or Flyway `outOfOrder`.

**Conventions:** UUID primary keys, `Instant` in UTC, explicit constraints and indexes, and no destructive cascades on application history.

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

Platform tests are built. Company tests, invitations and coding questions in tests are still planned.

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

## 8. Code execution (disabled)

Arbitrary code execution is off: `JUDGE_ENABLED=false`, and practice reports `judgeAvailable: false`.
- Coding questions show the prompt and sample cases with the banner "Code execution is unavailable in this build".
- The answer endpoint returns 400 `UNSUPPORTED_QUESTION_KIND` for coding questions.
- No coding verdict and no evidence ever comes from a fixture or an infrastructure failure.

**Before turning it on (planned, behind `JudgePort`):**
- Use a patched Judge0 CE (1.13.1 or later) on a separate disposable host, over a private network.
- The judge host must have no app secrets, no database access, no Docker socket or host mounts, and no outbound internet for submissions.
- Python 3 only, with these limits per submission: 2 s CPU, 5 s wall, 128 MB memory, 32 KB source, 16 KB output per case, 10 cases and 2 concurrent jobs.
- `POST /submissions` returns 202. A worker claims jobs with `FOR UPDATE SKIP LOCKED` and a lease, and retries transient errors twice.
- Sample runs never earn evidence. Hidden case data is never returned.
- Never run student code through `Runtime.exec`, `ProcessBuilder`, a shell, `eval`, the app containers or the browser.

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
| Migration numbers | V1 identity, V2 learning, V3 assessments, V4 jobs, V5 judge. `audit_events` moved to V1. V4 shipped before V3 (§4) |
| CSRF | `GET /api/v1/auth/csrf` → `{headerName: "X-CSRF-TOKEN", token}`; refetch after login, logout and registration |
| Current user | `CurrentUser(id, role)` from `@AuthenticationPrincipal AuthenticatedUser`. Errors through `ApiException` and `GlobalExceptionHandler` |
| Skill catalog | Exactly the seven track skills, with the slugs in §5. A legacy `ai-ml-theory` row is renamed to `ai-ml` |
| Verified level | Stored in `student_skills.verified_level`, raised only through `raiseVerifiedLevel`, with `skill_evidence` as the record (V3) |
| Platform test results | Score only, no per-question correctness. A pass is final; a failure waits a configurable cooldown (24 hours by default) |
| Migration order | Flyway `out-of-order: true`, because V3 shipped after V4 |
| Admin bootstrap | From environment variables at startup; no default password |
| Code judge | Disabled for the MVP; coding is practice-only and unverified |
| SQL | Labelled theory and output prediction; never executed |
| Applicant view | No CGPA in the recruiter view or the match |
| Questions | `explanation_md` added; practice and test questions are separate (`purpose`) |
| Labs | Mapped by lesson slug instead of a Markdown directive |
| UI | Mehedi's redesign is final; feature owners restyle their pages to match |

Still-open proposals (role templates, the level ladder and others) are listed in [PLAN.md](PLAN.md#open-proposals).
