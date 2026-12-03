# CampusBridge status

Updated 2026-12-04. `dev` is at `0b0306a` (PR #21). Agents and contributors: update this file with every change that lands. Record the commands and their actual results. Never mark work done without evidence.

## Where things stand

| Area | State | Owner |
| --- | --- | --- |
| Scaffold, Compose, gateway, CI, `run.py`, release workflow | Done | Akram |
| Sign-in, sessions, CSRF, roles, admin bootstrap and approval, audit | Done | Akram |
| Student profile, private PDF CVs, declared skills, demo accounts and CVs, backup and restore | Done | Akram |
| Skill catalog, learning API, content import, lesson progress | Done | Sojib |
| Practice API and pages (MCQ feedback; coding samples with judge off) | Done | Sojib |
| Learning UI redesign, six interactive labs, in-lesson quick check | Done | Sojib |
| Jobs, search, explained match, applications, recruiter review, demo jobs | Done | Mim |
| Final UI: landing page, Navbar and Footer, sign-in pages, `/docs`, Bangla/English, light/dark | Done | Mehedi |
| Grading domain rules (`GradingService`, `EvidencePolicy`, `AttemptTiming`, `OutputNormalizer`) | Done, not wired | Sojib |
| V3 platform tests, verified evidence, `/skills` | **Next** | Sojib |
| Company tests, invitations, results | Pending | Sojib, Mim |
| Code judge | Disabled by decision | Sojib, Akram |

**Content:** 7 skills, 7 tracks, 14 lessons and 67 questions, plus 8 demo jobs. Each track has a level-1 test definition in its YAML file, waiting for V3.

**Latest full verification** (on `dev` after PRs #19 and #21):
- `sh ./mvnw clean verify`: 89 tests, 0 failures, 0 skipped, including Testcontainers PostgreSQL.
- Frontend: lint passed, 66 Vitest tests passed, and the build passed.
- Compose with the demo seed and admin variables: Playwright 8/8 passed. The specs cover foundation, student sign-up with profile and CV, a wrong password, admin approval, declared skills, learning with the SQL lab and quick check, practice with shortcuts and next/previous, and the recruitment journey including cross-org denial.
- GitHub CI (backend, frontend and smoke) passed on PR #21.

## Known limitations

- Verified levels stay at 0 until V3 platform tests write evidence, so every real student's match is 0% for now. Tests insert evidence only as fixtures.
- Recruiters cannot invite applicants to a test yet; the application-side hooks are ready.
- Coding questions cannot run (judge disabled) and SQL is theory-only. Both are labelled in the UI.
- The login rate limiter is in memory and resets on restart. CVs have no malware scan; use synthetic CVs only.
- Match-gap links go to `/learn`, not the specific track. Student sign-in lands on `/profile`.

## Next

V3 platform tests, verified evidence and `/skills` (Sojib). Then company tests and invitations with Mim. The full list is in [PLAN.md](PLAN.md#remaining-work).

## History

Newest first. Each entry gives the date, branch or PR, owner, what landed and how it was verified.

- **2026-12-04 · docs reorganization (Sojib).**
  - 15 Markdown files became 8:
    - `SYSTEM_DESIGN.md`, decision 001, `SECURITY.md`, the judge note and the adopted parts of `PROPOSAL.md` went into `ARCHITECTURE.md`
    - the build plan, team allocation and lane plan went into `PLAN.md`, together with the still-open proposals
    - `BUILD_STATUS.md` became `STATUS.md` and `DEMO_SCRIPT.md` became `DEMO.md`
    - the resolved Sojib → Akram handoff was removed; its decisions are in ARCHITECTURE §11
  - Internal links and code comments were checked.
- **2026-12-04 · PR #21 `feature/learning-ui` (Sojib).**
  - Emerald redesign of Learn, Track, Lesson and Practice.
  - Six browser-only labs, each labelled, with no code or SQL executed: binary search, BFS, CPU scheduling, subnet, TCP, SQL.
  - Quick-check MCQs on lessons.
  - Practice in Bangla/English with 1–9 and Enter shortcuts and next/previous.
  - Verified: lint, 66 Vitest tests and the build passed. Playwright 8/8 passed on Compose. Light, dark, Bangla and 390 px screenshots showed no overflow. CI passed.
- **2026-12-04 · PR #19 integration (Sojib for Mim).**
  - Merged `dev` (Mehedi's UI) into recruitment. Navbar items for every role; the full menu shows from 1280 px.
  - The legacy `ai-ml-theory` slug is renamed to `ai-ml`. Duplicate `/skills` removed from OpenAPI. Tests count fixtures from the database.
  - Verified: `mvnw clean verify` 89 tests. Vitest 48 passed. Playwright 8/8 passed. Compose: 7 skills, 7 tracks, 14 lessons, 67 questions, 8 jobs.
- **2026-12-04 · `feature/practice`, PR #17 (Sojib).**
  - Practice API (student only, stateless, no answer keys, assessment questions 404) and the practice pages.
  - Verified: `mvnw verify` 86 tests, including `PracticeIntegrationTest` (5). Vitest 29 passed. Playwright 5 passed.
- **2026-12-04 · `feature/recruitment-matching` (Mim).**
  - V4 jobs and applications. Job CRUD, publish and close, search and filters, `MatchCalculator`, apply, withdraw and timeline.
  - Recruiter applicant review, decisions and CV snapshot download.
  - AI/ML and backend-design content, 8 demo jobs. Dashboards, job and applicant pages.
  - Verified: `mvnw clean test` 79 tests, including `RecruitmentIntegrationTest` (11) on PostgreSQL. Vitest 37 passed on Node 22.23. Playwright 5 passed. The smoke test passed. Data survived an API restart. Screenshots at 1280 and 375 px.
- **2026-12-04 · declared-skill editor and `run.py`, PR #14 (Akram).**
  - The profile edits declared skills through `PUT /students/me/skills`; verified levels are shown separately.
  - `run.py` is a one-command launcher.
  - Verified: Vitest 29 passed. Playwright 4 passed and 1 skipped (admin). `run.py`: fresh `.env`, health, demo login and `--stop` checked.
- **2026-12-03 · `feature/learning-v2`, PR #15 (Sojib).**
  - V2 migration, `SkillCatalog`, `LearningContentImporter`, and the tracks, lessons and progress API.
  - Verified: `mvnw verify` 56 tests, including `LearningIntegrationTest` (4). Compose import was idempotent across a restart. Playwright 4 passed.
- **2026-12-03 · `feature/fronted-ui` (Mehedi).**
  - Theme and language providers, en/bn dictionaries, Navbar and Footer, landing page, `/docs`, the logo, URL-prefixed fields, and the sign-in pages redesign.
  - Verified: lint, 31 Vitest tests and the build passed. Headless Chrome against `vite preview` with stubbed APIs. No Compose e2e run.
- **2026-12-03 · Phase 6 content, CVs and backup (Akram).**
  - Networking and OS tracks.
  - `SyntheticCvPdf` CVs for the demo students.
  - `restore.sh`, `backup-cvs.sh` and `restore-cvs.sh`.
  - Verified: `mvnw verify` 52 tests. `pypdf` strict read the CV. A full restore after `down -v` gave byte-identical CVs.
- **2026-12-03 · Phase 1 (Akram), PR #6 and follow-ups.**
  - V1 migration, sessions, registration, rate limit, admin bootstrap, organization approval with audit, profile, private CV upload, declared and verified skills (`raiseVerifiedLevel`), demo accounts, and the frontend sign-in, profile and admin screens.
  - Verified: `mvnw verify` 42 → 52 tests on Testcontainers PostgreSQL. Playwright 4 passed. Compose checks for approval, CV size limits, restart persistence and seed idempotence.
- **2026-12-02 · grading domain, demo content and first learning pages, PRs #3–#5 (Sojib).**
  - Pure grading and evidence rules (22 tests).
  - Programming, DSA and SQL content validated by `ContentFixturesTest`.
  - Learning pages against the contract.
- **2026-12-02 · team plan and proposal, PRs #2 and #1 (Mehedi, Sojib).**
  - Team allocation and the product proposal for review.
  - Release workflow for `dev` → `main`.
  - Verified: Windows `mvnw verify` 26 tests. Vitest 18 passed. Compose smoke and Playwright passed.
- **2026-11-30 · Phase 0 scaffold.**
  - Modules, Maven Wrapper, npm lockfile, Compose with a private database and CV volume, gateway on loopback, CI, the React shell with live health, and `scripts/run.ps1`.
  - Verified: 2 MockMvc tests and 3 Vitest tests passed. The smoke script and Playwright passed. A restart kept `.env` and the database.
