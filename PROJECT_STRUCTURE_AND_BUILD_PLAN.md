# CampusBridge — Repository Structure & 48-Hour Build Plan

Plan assumes a team of 3–4 with parallel work; for solo development prioritize the vertical slice and defer nonessential UI/admin. All times relative to hackathon start, not calendar dates. Reserve rest and integration buffers; 48 hours elapsed is not 48 hours of continuous individual work.

## 1. Repository layout
```text
campusbridge/
├── AGENTS.md
├── SYSTEM_DESIGN.md
├── PROJECT_STRUCTURE_AND_BUILD_PLAN.md
├── README.md
├── .gitignore
├── .env.example
├── compose.yaml
├── compose.judge.yaml           # optional isolated judge deployment; never public
├── Makefile                     # optional command shortcuts
├── .github/workflows/ci.yml
├── docs/
│   ├── BUILD_STATUS.md
│   ├── API_CONTRACT.md
│   ├── SECURITY.md
│   ├── DEMO_SCRIPT.md
│   └── decisions/001-modular-monolith.md
├── infra/
│   ├── gateway/Dockerfile
│   ├── gateway/nginx.conf
│   └── judge/README.md
├── scripts/
│   ├── seed-demo.sh
│   ├── smoke-test.sh
│   └── backup.sh
├── backend/
│   ├── pom.xml
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── .mvn/wrapper/
│   ├── Dockerfile
│   └── src/
│       ├── main/
│       │   ├── java/com/campusbridge/
│       │   │   ├── CampusBridgeApplication.java
│       │   │   ├── config/
│       │   │   │   ├── SecurityConfig.java
│       │   │   │   └── OpenApiConfig.java
│       │   │   ├── common/
│       │   │   │   ├── ApiError.java
│       │   │   │   ├── GlobalExceptionHandler.java
│       │   │   │   ├── PageResponse.java
│       │   │   │   └── CurrentUser.java
│       │   │   ├── identity/       # User, Role, AuthController/Service/Repository, dto/
│       │   │   ├── profile/        # StudentProfile, StudentSkill, CvFile, StoragePort, LocalStorageAdapter
│       │   │   ├── organization/   # Organization, OrgMember, OrgAuthorizationService
│       │   │   ├── learning/       # Skill, Track, Module, Lesson, Progress, LearningService
│       │   │   ├── practice/       # Question, QuestionOption, CodingCase, PracticeService
│       │   │   ├── assessment/     # Assessment, Invitation, Attempt, Answer, GradingService, SkillEvidence
│       │   │   ├── judge/          # Submission, JudgeJob, JudgePort, Judge0Adapter, DisabledJudgeAdapter, JudgeWorker
│       │   │   ├── recruitment/    # Job, JobSkill, Application, ApplicationEvent, RecruitmentService
│       │   │   ├── matching/       # MatchService, MatchResult, MatchController
│       │   │   └── admin/          # AdminController, OrganizationApprovalService, AuditEvent
│       │   └── resources/
│       │       ├── application.yml
│       │       ├── application-demo.yml
│       │       ├── db/migration/
│       │       │   ├── V1__identity_organizations_profiles.sql
│       │       │   ├── V2__learning_questions_progress.sql
│       │       │   ├── V3__assessments_evidence.sql
│       │       │   ├── V4__jobs_applications.sql
│       │       │   └── V5__judge_and_audit.sql
│       │       └── demo/           # original lesson/question fixtures; demo profile only
│       └── test/java/com/campusbridge/ # mirror modules; integration/ and security/
└── frontend/
    ├── package.json
    ├── package-lock.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── index.html
    ├── Dockerfile
    ├── public/
    ├── src/
    │   ├── main.tsx
    │   ├── app/                  # router.tsx, providers.tsx, layouts, guards
    │   ├── api/                  # client.ts, types.ts, errors.ts, csrf.ts
    │   ├── components/           # shared UI, navigation, forms, feedback
    │   ├── features/
    │   │   ├── auth/
    │   │   ├── profile/
    │   │   ├── dashboard/
    │   │   ├── learning/
    │   │   ├── practice/         # editor, verdict panel, theory questions
    │   │   ├── assessments/      # timer, answer navigator, results
    │   │   ├── jobs/             # filters, detail, match breakdown
    │   │   ├── applications/
    │   │   ├── recruiter/        # org onboarding, jobs, applicants, test builder
    │   │   └── admin/
    │   ├── hooks/
    │   ├── lib/
    │   └── styles/index.css
    └── tests/                    # unit/ and e2e/
```
Each backend feature package has its own `dto/`, controllers, services and repositories as needed; do not create empty placeholder classes. Each frontend feature contains `pages/`, `components/`, `api.ts`, `types.ts` as needed. Migration names are proposed: once applied, never edit; subsequent changes append. No generated folders or CVs in Git.

## 2. Team ownership and coordination
| Lane | Primary responsibility | Integration contract |
|---|---|---|
| A — platform/backend | Repo, schema, auth, profiles/CV, organizations, infra | Auth/me, profile, membership, migrations, gateway |
| B — learning/assessment | Lessons, questions, grading, evidence, judge adapter | Assessment and submission API; verified skill contract |
| C — recruitment/matching | Jobs, filters, match calculation, applications, invitations | Job and application APIs; use verified evidence service |
| D — frontend/integration | Design system, routing, shared client, key screens, smoke/demo | Typed contracts, feature owners contribute their UI |

For 3 people combine D with feature ownership; for solo follow A→B→C vertical slices and use simpler UI. Freeze shared DTO/enums early; assign migration numbering to A; each lane owns feature files, no simultaneous editing shared files without coordination. Use short feature branches and review PRs; integrate at least every 4–6 hours. No long-lived divergent branches. Use realistic seed data and one common demo scenario.

## 3. Phase-by-phase schedule
| Phase | Elapsed hours | Focus | Exit gate |
|---|---:|---|---|
| 0 | 0–2 | Align, contracts, repo, designs | Agreed P0, routes, DB IDs/enums, ownership |
| 1 | 2–8 | Foundation and access | Compose healthy, login and role/ownership tests |
| 2 | 8–16 | Learning and recruitment parallel | Lesson progress + published jobs/search usable |
| 3 | 16–24 | Assessment and application vertical slice | Real grades → evidence → match → apply |
| 4 | 24–32 | Recruiter testing and judge integration | Invitations, timed attempts, review, safe judge decision |
| 5 | 32–40 | Integration, security, UX | Full flow, negative tests, restart persistence |
| 6 | 40–46 | Demo packaging and rehearsal | Clean clone run, demo script, fallback |
| 7 | 46–48 | Freeze and final submission | Final artifacts, known limitations, no risky changes |

### Day 1 — Hours 0–24
**Phase 0 (0–2):** initialize Git, write README and BUILD_STATUS, choose stable compatible dependency versions, generate Spring/React skeleton, freeze API schemas and state enums, sketch student/recruiter dashboards and assessment workspace. Decide local ports and seeded job scenario. Prepare synthetic CV. Gate: every lane knows exact interfaces.

**Phase 1 (2–8):** A sets up Postgres + Flyway + gateway, auth/session/CSRF, student/recruiter registration, organization pending/approval, profile and private CV adapter. D builds navigation, role routes, reusable forms and client. B/C design their migrations and unit tests in parallel. Gate: startup succeeds; student and recruiter logins work; admin approval required; unauthorized and cross-org access tests fail as expected.

**Phase 2 (8–16):** B implements tracks/modules/lessons, progress, MCQ bank and practice feedback; seed all seven tracks and 21 questions. C implements job CRUD, publish rules, filters, pagination and matching service tests. D integrates dashboards, track/lesson UI and job listing. A adds file validation and seed runner. Gate: real lesson completion persists and approved org's published job appears to students.

**Phase 3 (16–24):** B implements timed platform assessment, private answer keys, grade and evidence updates. C implements skill match breakdown, application uniqueness, CV snapshot and student status screen. D integrates assessment timer/results and job apply. Gate: score calculated by backend changes verified skill and job match; apply succeeds once, duplicate is rejected. Commit working Day 1 checkpoint and allow staggered rest. Do not leave first full integration to Day 2.

### Day 2 — Hours 24–48
**Phase 4 (24–32):** B/C implement recruiter question creation, assessment builder, publish/version freeze, invitations and result review. B investigates Judge0 deployment on separate disposable VM/host; integrate only if patched, isolated and validated with harmless test cases (accepted, wrong answer, timeout). D adds coding workspace and recruiter UI. A verifies authorization, upload and deployment settings. Gate: candidate can complete invited theory test, recruiter sees grade. Judge works safely or is disabled explicitly by hour 32; no risky late sandbox work.

**Phase 5 (32–40):** complete status transitions, application timeline, skill gap links and polish. Add tests for wrong roles, cross-org access, CSRF, deadline expiry, duplicate apply, private CVs, hidden keys, judge unavailable. Test responsive layout, empty/error states and restart persistence. Run clean build, fix high-impact bugs, avoid new features. Gate: end-to-end smoke suite passes, known failures documented.

**Phase 6 (40–46):** prepare demo accounts, resettable dataset, seed 3 fictional companies/8 jobs, 7 tracks, 21 MCQs, 5 coding prompts. Record demo backup, screenshots, architecture diagram and pitch. Optional cloud preview only if free signup works; no judge public exposure. Rehearse clean local deployment and offline-after-build fallback. Gate: fresh environment launches and demo story works without paid APIs.

**Phase 7 (46–48):** feature freeze, review README and submission requirements, verify links and credentials (demo only), tag release, save pg_dump + demo assets locally, rerun smoke test, submit. Document incomplete features honestly. Reserve last two hours for failures, not feature additions.

## 4. Local setup and deployment contracts
Prerequisites: OpenJDK 21, Node supported LTS compatible with Vite, Git, Docker Engine + Compose or compatible local alternative, sufficient disk/RAM. Initial dependency/image downloads need internet. Compose services: `db` (private network, persistent data), `api` (private, healthcheck, persistent CV volume), `gateway` (public local port 8080 or configured port). Avoid host DB exposure except explicit localhost development override. Optional judge is independently provisioned on an isolated host; never automatically attach it to app DB network. Default `JUDGE_ENABLED=false`.

Proposed `.env.example` keys (placeholders only):
```dotenv
POSTGRES_DB=campusbridge
POSTGRES_USER=campusbridge
POSTGRES_PASSWORD=replace_with_local_secret
APP_PORT=8080
APP_PROFILE=local
CV_STORAGE_PATH=/data/cvs
MAX_CV_BYTES=5242880
JUDGE_ENABLED=false
JUDGE_BASE_URL=
JUDGE_API_TOKEN=
DEMO_SEED_ENABLED=false
```
Demo seed must be explicit profile-only, idempotent and never enabled in public production. Generate demo passwords locally or document disposable credentials; avoid real accounts. Commands below are target interfaces to implement, not claims of existing files:
```bash
cp .env.example .env
# Set local credentials before startup
docker compose up --build -d
docker compose ps
# tests
(cd backend && ./mvnw test)
(cd frontend && npm ci && npm run test && npm run build)
# after smoke-test script exists
bash scripts/smoke-test.sh
```
Windows: use `Copy-Item`, `mvnw.cmd` and equivalent shell commands or WSL. Vite dev server proxies `/api` to backend at configurable localhost port; gateway exposes one origin in Compose. Add CI with backend test, frontend lint/test/build; use PostgreSQL service for integration. Keep cloud optional; Render free may sleep and has ephemeral filesystem, so use private remote CV storage before public preview; Supabase free database has quotas. Check signup and terms before relying on either. No guarantee of cloud eligibility without a card; local is baseline.

## 5. Acceptance checklist
- [ ] Student/recruiter registration, session, logout; admin approval; role isolation.
- [ ] Student academic profile, private synthetic PDF CV and authorized download.
- [ ] Seven tracks, meaningful lessons, progress and practice quiz feedback.
- [ ] Server-timed theory test, deterministic scores, verified evidence, no keys exposed.
- [ ] Job publish, search/filter, explanation and missing skill recommendations.
- [ ] Unique application and recruiter applicant view; status visible to student.
- [ ] Company assessment builder, invitation, grading and authorized result view.
- [ ] Coding editor and real isolated judge if safe; otherwise clear disabled/manual mode.
- [ ] SQL exercise safe or labeled theory fallback.
- [ ] Cross-org/ownership, CV, deadline, duplicate, score and failure tests.
- [ ] Clean clone startup, persistence after restart, seed reset, reproducible demo.

## 6. Five-minute judging narrative
0:00–0:40: Explain university-to-job gap and two-sided product. 0:40–1:35: student completes profile/CV and learning quiz. 1:35–2:25: test earns verified evidence; job match updates with gap explanation. 2:25–3:05: filter jobs and apply. 3:05–4:10: recruiter publishes vacancy, views applicant, invites to assessment, reviews result (use preseeded completed attempt if time is short, explicitly identify it). 4:10–4:40: student sees status; show code judge only if real and safe. 4:40–5:00: architecture, free local stack, future peer mentoring and pilot metrics. Have a prerecorded fallback and screenshots; never pass fixtures off as live results.

## 7. Cut order if time runs short
First cut cloud deployment, advanced analytics, AI, mentoring, extra languages, custom animations and email. Next reduce question counts beyond meaningful seeds, simplify admin and UI, defer executable SQL and advanced coding judge if unsafe. Preserve auth/ownership, real DB, theory grading, evidence, matching, applications and recruiter invitation flow. If company coding execution is unavailable, disclose that exact gap; do not claim all requested features are complete.
