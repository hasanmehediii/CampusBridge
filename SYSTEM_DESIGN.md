# CampusBridge — System Design

> Version 1.0 | Hackathon MVP | CSE-focused | 48 hours

## 1. Product vision
Bridge the gap between university education and actual IT employment through a single learning, practice, assessment and recruitment platform. Unlike a course catalog or job board alone, CampusBridge connects job requirements to measurable learning evidence and gives organizations a way to assess applicants directly.

**Student journey:** academic profile + CV → target role → skill gap → lessons → practice → verified assessments → matching jobs → application → company test → result/status.

**Organization journey:** register → approval → publish vacancies and required skills → receive applications → configure coding/theory tests → invite candidates → review results → update application status.

The platform is initially intended for CSE students and early-career IT roles, including internships. It is not an accredited certification service or an automated hiring decision maker.

## 2. Scope and priorities
| Capability | P0: working demo | P1: after core flow |
|---|---|---|
| Identity | Student, recruiter, admin; organization membership | Email verification, SSO, multi-admin invitations |
| Profile | University, degree, semester, graduation year, CV upload, skills, links | CV parsing, portfolio verification |
| Learning | Skill tracks, lessons, examples, quizzes, progress | Adaptive recommendations, peer mentoring, discussion |
| Practice | MCQ, coding editor, SQL via controlled exercises | More languages, advanced labs, project review |
| Assessment | Timed theory and coding tests, server grading, results | Randomized pools, manual rubric grading, integrity review |
| Recruitment | Company job CRUD, filters, skill match, apply, recruiter dashboard | Notifications, interview scheduling, exports |
| Administration | Approve organizations, seed/manage question bank | Moderation, audit search, analytics |

## 3. Architecture decision
Use **Java 21 + Spring Boot (supported stable release) + PostgreSQL** in a modular monolith. Java provides static typing, mature security and transactional data access; Go is attractive for low memory, C# is equally capable, Python/FastAPI is fast to prototype. For this relational, role-heavy workflow Java is a strong default if the team can work with it. Do not build microservices, Kubernetes or a separate AI service during the hackathon. The code judge is a separate trust boundary, not a module executing arbitrary code inside the API.

### Stack (no paid APIs or cards required for local deployment)
| Layer | Technology |
|---|---|
| Frontend | React + TypeScript + Vite, Tailwind CSS, React Router, TanStack Query |
| Editor | Monaco Editor (lazy loaded) |
| Backend | Java 21 (OpenJDK), Spring Boot Web, Security, Validation, Data JPA, Actuator |
| Database | PostgreSQL, Flyway migrations |
| Authentication | Spring Security, BCrypt, server-side HTTP session; secure cookie + CSRF |
| CV storage | Private local volume via StoragePort; optional private Supabase Storage adapter later |
| Judge | JudgePort + patched, isolated self-hosted Judge0 CE, optional local runner profile; no public judge dependency |
| Testing | JUnit 5, MockMvc, PostgreSQL integration tests, Vitest, Playwright smoke tests |
| Build/run | Maven Wrapper, npm lockfile, Docker Engine/Compose or Podman-compatible local setup, Git |
| API docs | OpenAPI via compatible springdoc dependency |

Production-like demo: build React static assets into an Nginx gateway image; proxy `/api` to Java so browser sees one origin. In development Vite proxies `/api` to port 8080. Local Docker Compose is the guaranteed no-card baseline (existing machine and internet required). Optional public preview: Render free web service + Supabase free PostgreSQL, subject to signup eligibility, current quotas and sleep; persistent CV storage needs a private remote adapter before cloud deployment. Do not expose the judge or use a public deployment for untrusted code unless isolated infrastructure is verified. Free cloud is not a production SLA; do not rely on it for the judging session. Avoid Vercel Hobby for commercial use. No paid LLM, email, SMS, domain or credit-card trial is required.

References: https://docs.spring.io/spring-boot/how-to/docker-compose.html ; https://render.com/docs/free ; https://supabase.com/pricing ; https://github.com/judge0/judge0 ; https://github.com/judge0/judge0/security/advisories ; https://vercel.com/docs/plans/hobby

## 4. Logical architecture
```mermaid
flowchart LR
 S[Student] --> UI[React UI / Gateway]
 R[Recruiter] --> UI
 A[Admin] --> UI
 UI --> API[Spring Boot REST API]
 subgraph Backend[Modular monolith]
 API --> I[Identity and profiles]
 API --> L[Learning and practice]
 API --> T[Assessments]
 API --> J[Jobs and applications]
 API --> M[Skill matching]
 API --> O[Organizations and admin]
 end
 I & L & T & J & M & O --> DB[(PostgreSQL)]
 I --> F[Private CV storage]
 T --> Q[(Submission queue in PostgreSQL)]
 Q --> W[Bounded judge worker]
 W --> X[Isolated Judge0 service]
 X --> W
 W --> DB
```
Modules expose service contracts; controllers never access another module's repositories directly. Use one database, migration history and API process; judge worker may run inside the API as a bounded background executor that only calls the isolated judge. Do not run student code in that process. Use DTOs rather than serializing JPA entities.

## 5. Roles and authorization
- STUDENT: own profile/CV, public approved jobs and published learning content, own progress, applications, invited tests/results.
- RECRUITER: own organization membership, jobs, applications and tests only; access submitted CV snapshots only for their organization's applicants.
- ADMIN: approve/suspend organizations, manage catalog/question bank and moderation; no unrestricted CV viewing by default.
- Organization ownership is a membership relationship, not a client-supplied role or org ID. New recruiter registration creates a pending organization; only admins can approve it. Never allow self-registration as admin.
- Deny by default; check ownership and membership at service layer on every resource access. UUIDs are not authorization. Anonymous access limited to public catalog/job previews.

## 6. Learning and evidence model
| Track | Seed topics and practice |
|---|---|
| Programming fundamentals | Variables, loops, functions, arrays, debugging; simple coding tasks |
| DSA | Complexity, searching, sorting, stacks, queues, trees, graphs; coding tasks |
| SQL and databases | SELECT, JOIN, GROUP BY, normalization, transactions, indexes; fixture queries |
| Networking | OSI/TCP-IP, DNS, HTTP, routing, subnetting; theory quizzes |
| Operating systems | Processes, threads, scheduling, memory, deadlocks; quizzes |
| AI/ML theory | Search, CSP, supervised learning, metrics, overfitting; quizzes |
| Backend design and logic | REST, authentication, validation, transactions, caching, system design cases |

Content hierarchy: track → ordered modules → lessons → practice exercises. Seed at least seven tracks, one meaningful lesson per track, 21 theory questions and 5 coding problems (original content), plus 3 SQL exercises if safe. Lessons use sanitized Markdown. Store completion independently from mastery; reading a lesson is not a verified skill. Self-declared skills are labeled separately. A passed platform assessment can establish verified evidence; company-specific results are private by default and excluded from global matching unless explicitly permitted.

For SQL practice use predefined fixture databases in an isolated read-only environment (separate from app DB) with a single SELECT, statement timeout, row limits, no arbitrary extensions or privileged functions. If not safely available, use SQL output-prediction MCQs, clearly labeled as theory, rather than running arbitrary SQL.

## 7. Assessment engine
Types: practice (immediate feedback), platform skill assessment (verified evidence), company assessment (invitation, restricted results). Question kinds: MCQ single choice, coding, optional SQL exercise. Free text/design answers are manual-review only (P1). No LLM grading required.

Lifecycle: DRAFT → PUBLISHED → CLOSED; invitation INVITED → STARTED → SUBMITTED/EXPIRED → GRADED. Publish freezes question versions, weights, duration, pass threshold and visibility. Attempt stores immutable start/deadline, question versions, responses and score. Use server UTC timestamps; enforce deadlines on save/submit; one attempt per invitation by default. Final submit idempotent; late attempts expire, grade saved answers according to published rule. Never send correct options or hidden tests in student payloads. Practice feedback can reveal explanations; company test feedback follows organization policy.

MCQ grade = selected option matches answer key ? question points : 0. Coding grade = points × passed weighted cases / total case weights; compilation errors score zero; infrastructure errors remain ungraded and retryable, never silently count as wrong. Total percent = 100 × earned / possible; pass if percent >= threshold. Keep score, grader version and evidence source. Use deterministic output normalization (trim trailing whitespace per line, normalize line endings), document per-problem rules.

### Code execution
`POST /submissions` validates allowed language, size, rate limit and attempt ownership; saves QUEUED submission + job atomically. Worker claims jobs with a lease (`FOR UPDATE SKIP LOCKED`), dispatches server-owned test inputs to JudgePort, polls boundedly, saves verdict/score; retries transient errors max twice. States: QUEUED, RUNNING, ACCEPTED, WRONG_ANSWER, TIME_LIMIT, MEMORY_LIMIT, COMPILE_ERROR, RUNTIME_ERROR, INFRA_ERROR. Return 202 + ID, poll GET status. Run sample and submit are separate: sample runs do not earn evidence; hidden case output never disclosed. MVP one language (Python 3); add Java/C++ only after working integration.

Use a patched judge release, private network, separate disposable VM/host without app secrets, no outgoing internet for submitted code, resource/time/output/process limits, no host mounts or Docker socket, no user-controlled compiler flags or URLs. Suggested start: 2 seconds CPU, 5 seconds wall, 128 MB memory, 32 KB source, 16 KB output per case, max 10 cases, 2 concurrent jobs. Confirm actual judge settings; container alone is not a sufficient security boundary. For hackathon fallback if isolation cannot be validated: disable arbitrary execution, show code editor + sample expected outputs and manual review, mark coding unverified; use a clearly labeled simulator only for prerecorded fixtures, never manufacture accepted verdicts or verified skills. Theory and recruiting still work.

## 8. Job discovery and matching
Jobs: title, organization, description, employment type (internship/full-time/part-time), experience level, work mode, location, salary range optional, application deadline, required/preferred skills with minimum level, status (DRAFT/PUBLISHED/CLOSED). Filters: text, skills, match threshold, role, type, location, work mode, experience and organization; paginate and sort by match or recency. Only published approved-org jobs before deadline accept applications.

Explainable deterministic match, not AI: for each skill, student verified level 0–3; required level 1–3; contribution min(verified/required, 1). Required weights 2, preferred weights 1. `match = round(100 * sum(weight*contribution)/sum(weight))`. No required/preferred skills → match unavailable, not 100%. Self-reported skills shown separately; no age, gender, university prestige or CGPA in match score. Example Java required level 2, SQL required level 2, Git preferred level 1; student levels 2,1,0 → 60%. Show matched skills, missing skills, recommended track links and evidence dates. Suggested mastery levels: 0 no evidence; 1 beginner test pass; 2 intermediate; 3 advanced. Do not claim proficiency from a single easy quiz; seed assessment levels explicitly. Score is advisory, not a hiring gate. Students can apply below a match threshold.

Application status: APPLIED → INVITED → ASSESSED → SHORTLISTED → OFFERED/REJECTED; WITHDRAWN allowed from nonterminal states by student. Allow direct shortlist/reject with explicit permitted transitions. Record history actor/time; unique student/job; snapshot CV and job requirements at application; no destructive cascade. Recruiter sees applicant profile, submitted CV, match breakdown, assessment results and status; final decisions human-owned.

## 9. Relational data model
All primary IDs UUID unless noted; created_at/updated_at UTC; foreign keys and explicit delete rules. Use normalized tables, migration-defined constraints and indexes.

| Table | Core fields / constraints |
|---|---|
| users | id, email unique normalized, password_hash, role, enabled |
| student_profiles | user_id PK/FK, name, university, degree, department, semester, graduation_year, cgpa optional, github_url, portfolio_url, bio |
| cv_files | id, student_id, storage_key unique, original_name, size, mime, sha256, created_at |
| organizations | id, name, website, description, status, approved_by |
| org_members | org_id, user_id, member_role; composite unique |
| skills | id, slug unique, name, category |
| student_skills | student_id, skill_id, declared_level, verified_level, evidence_at; composite unique |
| tracks | id, skill_id, slug, title, published |
| modules | id, track_id, title, position |
| lessons | id, module_id, title, body_md, position, published |
| lesson_progress | student_id, lesson_id, completed_at; composite unique |
| questions | id, owner_org_id nullable, kind, skill_id, difficulty, version, prompt, points, answer_key_json private |
| question_options | id, question_id, label, position |
| coding_cases | id, question_id, input, expected, hidden, weight |
| assessments | id, org_id nullable, type, title, status, duration_seconds, pass_percent, level, skill_id nullable |
| assessment_questions | assessment_id, question_id (immutable version), position, points |
| assessment_invitations | id, assessment_id, student_id, application_id nullable, expires_at; unique assessment/student |
| attempts | id, assessment_id, student_id, invitation_id nullable, started_at, deadline_at, state, score, submitted_at |
| answers | attempt_id, question_id, response_json, score; unique pair |
| submissions | id, student_id, question_id, attempt_id nullable, language, source, state, score, safe_result_json |
| judge_jobs | id, submission_id unique, lease_until, retries, state |
| skill_evidence | id, student_id, skill_id, attempt_id, level, score; unique attempt/skill |
| jobs | id, org_id, title, description, type, location, mode, level, salary_min/max nullable, deadline, status |
| job_skills | job_id, skill_id, required, min_level; unique pair |
| applications | id, job_id, student_id, cv_file_id, requirement_snapshot_json, status; unique job/student |
| application_events | id, application_id, actor_id, from_status, to_status, created_at |
| audit_events | id, actor_id, action, resource_type, resource_id, timestamp |

Indexes: jobs(status,deadline), jobs(org_id), job_skills(skill_id,job_id), applications(student_id,status), applications(job_id,status), attempts(student_id,assessment_id), judge_jobs(state,lease_until). Use optimistic locking for publish/status mutations; transactions for apply, submit, grading/evidence updates. Never expose private JSON fields in public DTOs.

## 10. REST API contract
Prefix `/api/v1`; JSON unless upload; errors `{code,message,fieldErrors,requestId}`; status 400 validation, 401 unauthenticated, 403 denied, 404 absent/hidden, 409 conflicts, 429 limits, 503 unavailable. List response `{items,page,size,total}` with default size 20, max 100.

| Method and path | Purpose |
|---|---|
| GET /auth/csrf; POST /auth/register/student; POST /auth/register/recruiter; POST /auth/login; POST /auth/logout; GET /auth/me | identity/session |
| GET/PATCH /students/me; PUT /students/me/skills; POST /students/me/cvs; GET /cvs/{id} | private profile & PDF CV |
| GET /skills; GET /tracks; GET /tracks/{id}; GET /lessons/{id}; PUT /lessons/{id}/progress | learn |
| GET /practice/questions; GET /practice/questions/{id}; POST /practice/questions/{id}/answer | practice (MCQ) |
| POST /submissions; GET /submissions/{id} | async judge, own attempts only |
| GET /assessments; GET /assessments/{id}; POST /assessments/{id}/attempts | eligible test/start |
| PUT /attempts/{id}/answers/{questionId}; POST /attempts/{id}/submit; GET /attempts/{id}/result | answer, finish, result |
| GET /jobs; GET /jobs/{id}; GET /jobs/{id}/match; POST /jobs/{id}/applications | job search/match/apply |
| GET /students/me/applications; POST /applications/{id}/withdraw | student tracking |
| GET/PATCH /organizations/{id}; GET/POST /organizations/{id}/jobs; PATCH /organizations/{id}/jobs/{jobId}; POST /organizations/{id}/jobs/{jobId}/publish | recruiter management |
| GET /organizations/{id}/jobs/{jobId}/applications; PATCH /organizations/{id}/applications/{id}/status | applicant review |
| GET/POST /organizations/{id}/assessments; POST /organizations/{id}/questions; PUT /organizations/{id}/assessments/{testId}/questions; POST /organizations/{id}/assessments/{testId}/publish; POST /organizations/{id}/assessments/{testId}/invitations | company testing |
| GET /organizations/{id}/assessments/{testId}/results | recruiter results |
| GET /admin/organizations; PATCH /admin/organizations/{id}/status | approval |

Example match response: `{"jobId":"uuid","score":60,"matched":["Java"],"gaps":[{"skill":"SQL","verified":1,"required":2}],"recommendations":["sql-basics"]}`. Define detailed request/response DTOs in OpenAPI before parallel work; use stable enums and do not trust frontend score/role/deadline.

## 11. UX screens
Student: landing → registration → profile setup/CV → dashboard (progress, next lesson, recommended jobs) → learning tracks → lesson → practice workspace (statement/editor/results) → assessments (timer, navigation, submit) → skill evidence → jobs (filters and match breakdown) → job detail → applications timeline.
Recruiter: organization onboarding/approval → dashboard → job editor → job detail/applicants → assessment builder (question types, duration, scoring, preview) → invitations → results/applicant detail.
Admin: pending organizations list, approve/suspend, minimal catalog moderation.
Use a shared design system, responsive sidebar, clear empty/loading/error states, keyboard-accessible forms, strong contrast. Avoid placeholder metrics and dead CTA buttons. Provide actual seed data, visibly demo-labeled.

## 12. Security, privacy and reliability
- Cookie HttpOnly, SameSite=Lax, Secure in HTTPS, rotate session on login, CSRF token for mutations, explicit origin and no wildcard credentialed CORS. BCrypt work factor benchmarked. Rate-limit login, upload and submission; generic auth errors. Use env secrets, no default production passwords.
- CV PDF only, <=5 MB, validate MIME/signature, random storage name, private path, no path traversal, attachment download and nosniff; malware scan before public production; no public URL. Consent to share with applied organization, allow removal of unshared files and account deletion policy; demo synthetic CVs only.
- Validate inputs, parameterized JPA queries, sanitized Markdown, no hidden answers or sensitive logs, org isolation, audit state changes. No real student data in seed. No facial proctoring or surveillance in MVP.
- Transactional submit/publish, idempotent apply, bounded judge queue, recover expired leases, structured logs with request IDs, `/actuator/health` minimal public output. Backups via pg_dump and persistent volumes; verify restore. Never expose database, worker or storage ports publicly.
- Test wrong-role requests, cross-org resource access, deadline race, duplicate application, score math, hidden-answer leakage, CV ownership, judge failure and retries. Target demo dataset ~100 users/30 jobs; no untested throughput claims.

## 13. Demo acceptance and future roadmap
A student registers, uploads synthetic CV, learns SQL/DSA, passes a theory test, optionally completes a real isolated coding test, sees verified skill and updated job match, filters and applies. Recruiter from approved org publishes job, sees applicant, creates and invites to timed mixed assessment, reviews results and shortlists. Student sees status. Another org cannot access that applicant. App restarts without losing data. If judge is disabled, the demo explicitly shows that limitation and no fabricated coding scores.

After hackathon: richer course content, peer mentors (verified senior students, moderation and feedback), personalized roadmaps, notifications, external portfolio evidence, manual rubric grading, secure production judge fleet, organization verification, accessibility audit and load testing. Validate success through completion-to-application conversion, skill gap reduction, recruiter test completion and interview outcomes; do not imply measured impact before pilot data.
