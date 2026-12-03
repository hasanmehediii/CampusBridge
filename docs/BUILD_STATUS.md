# CampusBridge build status

## Phase 0 repository scaffold

Updated 2026-11-30.

- Created the Java modules under `com.campusbridge`, the React feature folders, and the resources and test directories in the [build plan](../PROJECT_STRUCTURE_AND_BUILD_PLAN.md).
- Added the Maven Wrapper, locked npm dependencies, local Compose services, CI, the [API contract](API_CONTRACT.md), and the startup and smoke commands in the [README](../README.md).
- Added a React shell that reports the live Spring Boot health status. Compose keeps PostgreSQL and CV storage private and publishes the gateway on loopback.
- Checked all 53 planned directories. The Windows Maven Wrapper verification passed two MockMvc tests. `npm ci`, lint, all three Vitest tests, and the frontend production build passed. The npm audit reported zero vulnerabilities.
- Built both Compose images and the standalone frontend Dockerfile. PostgreSQL, the API, and Nginx started in a temporary Compose project, with only the gateway published on loopback.
- The HTTP smoke script and one Chromium Playwright test passed against Compose. Verified API routing, write access to the private CV volume from the API container, and that PostgreSQL could read the archive from the backup script.
- Added [the Windows launcher](../scripts/run.ps1). Verified first-run `.env` creation, launch from outside the repository, and restart with the original `.env` and database volume. The Playwright browser smoke test passed against the restarted stack.

## Pending product work

- **Handoff resolved:** [Sojib → Akram V2 decisions](handoffs/2026-12-02-sojib-to-akram.md) were decided on 2026-12-03 on `feature/identity-v1`. See the section below.
- Phase 1 starts with versioned identity, profile, and organization migrations, followed by session authentication, CSRF token handling, organization approval, and private CV upload.
- The migration and fixture directories are ready for feature slices. Demo seeding and business API routes are pending. The optional judge Compose configuration is deferred until isolated infrastructure is available.

## Team implementation plan

- The [48-hour team allocation](../team%20work%20allocation.md) assigns feature ownership, integration handoffs, verification, and demo delivery to Akram, Sojib, and Mim. Phase 1 is the next implementation step. Verification for this update covers Markdown structure and internal links.

## Assessment grading domain (Sojib)

Updated 2026-12-02. Plan: [learning, assessment and judge](plans/learning-assessment-judge-plan.md).

- Added pure domain rules with no database or HTTP yet. `GradingService` covers MCQ and coding grades, percent and pass threshold, and pending grades for queued or infrastructure-failed coding. `EvidencePolicy` lets only passed platform assessments create evidence and never lowers a verified level. `AttemptTiming` handles server deadlines and invitation expiry. `OutputNormalizer` compares judge output. `SubmissionState` holds the judge states.
- Output rule for all problems: line endings become `\n`, trailing whitespace per line and trailing blank lines are ignored.
- `sh ./mvnw test` on macOS with Java 21.0.8: 22 tests, 0 failures (20 new, 2 existing). Docker was not running, so Compose and PostgreSQL checks were not run.
- Next: V2/V3 migrations after the `skills` table ownership decision with Akram, then learning and practice APIs on real auth.

## Demo learning content: programming, DSA, SQL (Sojib)

Updated 2026-12-02. Format and rules: [demo content README](../backend/src/main/resources/demo/README.md).

- Added original synthetic content in `backend/src/main/resources/demo/learning/`: 3 tracks, 6 lessons, 12 practice MCQs with explanations (3 labelled SQL output-prediction theory exercises), 5 Python coding prompts with sample and hidden cases, and 3 level-1 platform assessments of 6 MCQs each.
- Coding outputs come from reference solutions run locally. SQL predictions were checked against the same fixture tables in SQLite. The app never executes SQL.
- `ContentFixturesTest` validates every `demo/learning/*.yml`, including teammates' future files: structure, unique slugs, answer keys, case rules, no raw HTML and the demo counts. A deliberately broken answer key made it fail as expected.
- `sh ./mvnw clean test` on macOS with Java 21.0.8: 6 tests, 0 failures on this branch. No loader yet: seeding needs the V2/V3 migrations.
- Skill slugs `programming-fundamentals`, `dsa` and `sql` are proposed until agreed with Mim.

## Learning pages (Sojib)

Updated 2026-12-02.

- Added `/learn` (track cards with progress), `/learn/tracks/:trackId` (modules, lessons, continue button) and `/learn/lessons/:lessonId` (Markdown lesson, mark complete, previous and next). The lesson route is lazy-loaded with its Markdown renderer. Raw HTML in lessons is dropped.
- Defined the four learning endpoints and the standard error shape in `docs/openapi.yaml`, marked `x-implementation-status: planned`. The backend does not serve them yet, so the pages show the "Please sign in" error state against the real API until the learning API and auth land.
- Added a minimal typed client (`src/api/client.ts`, `errors.ts`, `csrf.ts`), shared loading, error, empty and progress components, and an app header. These are placeholders for Akram's client and Mim's shared UI to replace or restyle. The CSRF helper assumes `GET /api/v1/auth/csrf` returns Spring's `{headerName, token}`; this needs confirming.
- Added `react-markdown` 10.1.0 and `remark-gfm` 4.0.1. `npm audit` reports 0 vulnerabilities. `@tailwindcss/typography` was tried and removed because it pulled in a moderate advisory.
- `npm run lint`, `npm run test` (18 tests, 0 failures) and `npm run build` passed on macOS with Node 25.2.1, which is outside the `engines` range of Node 22 or 24. A headless Chromium check against `vite preview`, with API responses stubbed from the demo content, confirmed rendering in light, dark and 375 px views, one h1 per page, mark complete with the CSRF header, lesson navigation, the error state and the 404 page. The stubs were only for this check and are not committed. Compose and the e2e suite were not run because Docker was not running.

## Dev integration and release workflow

Updated 2026-12-02.

- Integrated PRs #2–#5 into `dev`. Closed PR #1 contains the same proposal text as #2. The proposal remains open for review. The project instructions and system design govern architecture and scope.
- Windows Maven Wrapper `verify` passed 26 tests. On Node 22, `npm ci`, lint, all 18 Vitest tests, and the production build passed. A fresh Compose build, HTTP smoke check, and Chromium Playwright smoke test passed.
- Added the [release workflow](../.github/workflows/release.yml) for promotions to `main`. Local Git fixtures verified annotated tag numbering, commit notes for direct and rewritten histories, retries, and skipped unrelated pushes using a mocked GitHub API. GitHub publication awaits the first promotion.
- Phase 1 identity and the learning API are pending. The [Sojib to Akram handoff](handoffs/2026-12-02-sojib-to-akram.md) still tracks the V2 decisions.

## Phase 1 identity, organizations and profile (Akram)

Updated 2026-12-03. Branch `feature/identity-v1`.

**Decisions** (details in the [handoff](handoffs/2026-12-02-sojib-to-akram.md)):

- `skills` is created in V1. The learning module owns the catalog seed and `GET /skills`.
- Migrations: V1 identity, organizations, profile, skills, CV metadata and `audit_events`; V2 learning; V3 assessments and evidence; V4 jobs and applications; V5 judge. `audit_events` moved from V5 to V1.
- CSRF: `GET /api/v1/auth/csrf` returns `{headerName: "X-CSRF-TOKEN", token}`. Login and registration also need it.
- `CurrentUser(id, role)` comes from `@AuthenticationPrincipal AuthenticatedUser`. Error shape `{code,message,fieldErrors,requestId}` through `GlobalExceptionHandler` and `ApiException`.
- The student's name is stored once as `users.display_name`, not in `student_profiles`.

**Done:**

- `V1__identity_organization_profile.sql` with constraints and indexes.
- Session login, logout, `/auth/me`, student and recruiter registration, login rate limit, admin bootstrap from environment variables, and the request ID filter.
- Pending organizations, recruiter membership checks, and admin approval with an audit trail.
- `GET` and `PATCH /students/me`, OpenAPI and the API contract.
- Testcontainers PostgreSQL integration tests: CSRF, wrong role, cross-organization 404, duplicate email, validation, generic login errors, rate limit, session rotation, status transitions, and Unicode profile data.

**Verification:**

- `mvnw.cmd verify` on Windows with Java 21.0.9 and Docker 29.0.2: 42 tests, 0 failures, 0 skipped. The 17 integration tests ran against `postgres:17-alpine`.
- Compose project `cbsmoke` on port 18080 used a temporary password and admin account. Through the gateway, student and recruiter registration worked. The admin signed in and approved the organization, and the student got 403 on the admin API. After an API restart, the recruiter signed in and saw APPROVED.
- `scripts/smoke-test.sh` and Playwright were not rerun. The backend health endpoint they check was healthy in Compose.

**Next:**

1. Private PDF CV upload and download (`POST /students/me/cvs`, `GET /cvs/{id}`), a storage adapter, and signature and size checks.
2. A profile service method for verified skill levels that Sojib's evidence code calls.
3. Frontend sign-in, registration, role guards, and the admin approval screen, plus `apiPost` and `apiPatch` in the client.
4. Demo seed runner.

## Phase 1 private CV upload (Akram)

Updated 2026-12-03. Branch `feature/cv-upload` (based on `feature/identity-v1`, PR #6).

**Done:** `StoragePort` with a local private-directory adapter, `POST`/`GET /students/me/cvs`, `DELETE /students/me/cvs/{id}`, `GET /cvs/{id}`. PDF signature check, 5 MB and 5-per-student limits, random storage names, sanitized display names, audited upload and delete, file removed after commit on delete and on rollback after upload. `CvService.requireOwnedBy` and `openForApplication` are ready for the recruitment module.

**Verification:** `mvnw verify`: 47 tests, 0 failures, 0 skipped. `CvIntegrationTest` (5) covers the owner flow and stored bytes, other student, recruiter and anonymous access, non-PDF, empty, oversize, missing CSRF and the per-student limit.
Compose project `cbcv` on port 18080 through the gateway: registration 201, a 4 MB PDF upload, a 6 MB upload rejected with 413 `FILE_TOO_LARGE`, then an API restart, sign-in and download 200 as a PDF attachment with identical bytes. Anonymous download got 401. The stack was removed with `down -v`.

**Not done:** frontend CV screen; recruiter download via applications (needs Mim's applications); no malware scan.

## Phase 1 student skills (Akram)

Updated 2026-12-03. Branch `feature/student-skills`.

**Done:** `GET`/`PUT /students/me/skills` for self-declared levels. `StudentSkillService.raiseVerifiedLevel(studentId, skillId, level, evidenceAt)` is for the assessment module: it needs an open transaction (`MANDATORY`), uses one atomic upsert with `GREATEST`, so the level never decreases, and keeps the first evidence time for a level. `verifiedLevels(studentId)` is for matching. A declared update never changes verified levels, and a row with verified evidence is kept when the student removes the declared skill.

**Verification:** `mvnw verify`: 50 tests, 0 failures, 0 skipped. `StudentSkillIntegrationTest` (3) covers replacing declared skills, unknown, duplicate and out-of-range skills, an ignored client `verifiedLevel`, recruiter 403, anonymous 401, never-decreasing verified level and the required transaction.

**Depends on:** the skill catalog seed (Sojib). Until then `PUT` returns `UNKNOWN_SKILL` for every skill.

## Phase 1 frontend auth, profile and admin screens (Akram)

Updated 2026-12-03. Branch `feature/frontend-auth`.

**Done:**

- The API client has `apiPost`, `apiPatch`, `apiDelete` and `apiUpload` (multipart), and handles 204 responses.
- Pages: sign-in, student and recruiter registration, the student profile with CV upload, list, download and delete, and read-only skills that keep declared and verified levels separate.
- The recruiter organization page shows the status and lets the recruiter edit details. The admin organization approval screen filters by status, pages through results, and approves, rejects, suspends or reinstates.
- `RequireRole` route guards. The role-based menu has sign-out. The CSRF token is dropped and the user cache cleared whenever the session changes.
- Shared form components: fields with server field errors, buttons, badges and alerts.

**Verification:**

- `npm run lint`: clean. `npm run build`: passed. `npm run test`: 26 tests passed.
- Playwright against Compose (`cbfe`, port 18080), 4 tests passed:
  - Foundation.
  - A student registers, saves the profile, uploads a CV, signs out and signs back in, and the data is still there.
  - A wrong password shows an error.
  - An admin approves a new recruiter organization, the recruiter sees Approved, and the recruiter gets "No access" on the admin page.
- `admin-approval.spec.ts` runs only when `CAMPUSBRIDGE_E2E_ADMIN_EMAIL` and `CAMPUSBRIDGE_E2E_ADMIN_PASSWORD` are set; otherwise it is reported as skipped.

**Not done:** editing declared skills needs Sojib's `GET /skills`.

## Phase 1 demo accounts (Akram)

Updated 2026-12-03. Branch `feature/demo-seed`.

**Done:**

- `DemoSeedRunner` runs only with `DEMO_SEED_ENABLED=true` and a `DEMO_PASSWORD` of at least 10 characters.
- It creates 3 students with profiles, 3 recruiters whose organizations are approved by the bootstrap admin, and 1 recruiter with a pending organization. All accounts use `@demo.campusbridge.local` and every name is marked "(Demo)".
- It is idempotent, and it runs after `AdminBootstrap`.
- `run.ps1` generates `DEMO_PASSWORD`. Compose passes it to the API.

**Verification:**

- `mvnw verify`: 52 tests, 0 failures, 0 skipped. `DemoSeedRunnerIntegrationTest` (2) covers running twice, labels, statuses, sign-in, a weak password and the no-admin case.
- Compose project `cbseed` with the seed enabled: the first start created 7 accounts and the restart created 0. The demo recruiter signed in with an APPROVED organization. The stack was removed with `down -v`.

**Not here:** learning content, jobs and assessments seeds belong to their modules (Sojib, Mim).

## Phase 6 networking and operating systems content (Akram)

Updated 2026-12-03. Branch `feature/net-os-content`.

**Done:** `demo/learning/networking.yml` and `operating-systems.yml` contain original content. Each track has 2 lessons, 3 practice MCQs and a 5-question level-1 assessment. The answers to the subnet, scheduling and paging questions were worked out by hand. The explanations in the lessons show the working.

**Verification:** `ContentFixturesTest` now requires both files and passes. `mvnw verify`: 52 tests, 0 failures, 0 skipped. The content loader belongs to Sojib's learning module.

## Phase 6 synthetic demo CVs (Akram)

Updated 2026-12-03. Branch `feature/demo-cv`.

**Done:** each demo student gets a one-page synthetic PDF CV marked "SYNTHETIC DEMO CV - fictional person". The PDF is generated in code by `SyntheticCvPdf`, with no library and no external content. It is stored through `CvService.storeSynthetic`, which applies the upload checks and requires a transaction, so it goes to the same private storage and audit as an upload.

**Verification:** `mvnw verify`: 52 tests, 0 failures, 0 skipped. The seed test downloads the CV and checks the PDF header, trailer and every xref offset. In Compose with the seed on, the demo student downloaded the CV and `pypdf` in strict mode read 1 page with the expected text.

## Phase 6 backup and restore (Akram)

Updated 2026-12-03. Branch `feature/backup-restore`.

**Done:** `scripts/restore.sh` runs `pg_restore --clean --if-exists --no-owner --single-transaction`. `scripts/backup-cvs.sh` and `scripts/restore-cvs.sh` back up and restore a tar of the private CV volume through the API container. The README explains the steps.

**Verification:** Compose project `cbbak` with the demo seed on:

1. The demo student downloaded their CV.
2. The database dump (23 KB) and CV archive (10 KB) were taken.
3. `down -v` deleted both volumes.
4. A fresh start had 1 user, the bootstrap admin.
5. After restoring both and restarting the API there were 8 users. The demo student signed in and downloaded a CV byte-identical to the one from before the backup.
6. The stack was removed with `down -v`.

## Phases 2–3 recruitment and matching (Mim)

Updated 2026-12-04. Branch `feature/recruitment-matching` (based on `dev`).

**Decisions:**

- **Migration order.** `V4__jobs_applications.sql` references only V1 tables, so it applies before V2/V3 exist. Databases created from this branch must be recreated (`down -v`) or migrated with `outOfOrder` once V2/V3 land, because Flyway rejects lower versions added after V4. V3 cannot have a foreign key to `applications` (created later in V4). Sojib: keep `assessment_invitations.application_id` as a plain nullable UUID in V3, and add its foreign key in V5 or later.
- **Skill slugs** (agreed for matching): `programming-fundamentals`, `dsa`, `sql`, `networking`, `operating-systems`, `ai-ml`, `backend-design`. Track slug equals skill slug, so match gaps name the track.
- **`GET /api/v1/skills`** and the read-only `learning.SkillCatalogService` were added because the job editor and matching needed them first. Sojib owns the learning module and may replace either; keep the response shape `{id,slug,name,category}`. The demo seed inserts the seven skills with `ON CONFLICT (slug) DO NOTHING`, so a later catalog loader that upserts by slug stays compatible.
- **Status changes.** Recruiters set SHORTLISTED, OFFERED or REJECTED by hand. INVITED and ASSESSED come only from the assessment module through `ApplicationService.recordInvitation` and `recordAssessed`. Both need the caller's transaction and are safe to retry. `requireForInvitation` checks recruiter eligibility. Students may withdraw from any nonterminal status. One application per student and job, including withdrawn ones.
- **Match.** Pure `MatchCalculator`: required weight 2, preferred 1, `min(verified/required,1)`, rounded half up. No skills → unavailable. Reads only `student_skills.verified_level` through `StudentSkillService.skillLevels`, so company test results never count. Applicant matches use the requirement snapshot with current evidence.
- **Small additive changes to Akram's modules:** `ProfileService.applicantView` (applicant profile without CGPA, for recruiters of that application only) and `StudentSkillService.skillLevels`.

**Done:**

- V4 migration with jobs, job skills, applications (jsonb requirement snapshot, unique job/student), application events and the planned indexes.
- Backend: job CRUD, publish and close; student search with text, skill, type, mode, level, location, organization, minimum match, sort and pagination; explained match; apply, withdraw and timeline; recruiter applicant list, review, status decisions and CV snapshot download; audit events.
- Content: AI/ML theory and backend design tracks (`ai-ml.yml`, `backend-design.yml`), each with 2 original lessons, 3 practice MCQs and a 5-question level-1 assessment. The loader is still Sojib's.
- Demo seed (`RecruitmentDemoSeed`, demo profile only, idempotent): the seven catalog skills and eight published, fictional jobs across the three approved demo organizations.
- Frontend: student dashboard, job search with URL filters, job detail with match breakdown and apply, application timeline with withdraw; recruiter jobs list, job editor, job detail with applicants, and applicant review with decisions and CV download. Shared `layout.tsx` (page header, card, stat, pagination), `SelectField`, `ConfirmButton`, an info badge tone, and role navigation for the new pages.
- Docs: OpenAPI and the API contract cover every new route.

**Verification:**

- `mvnw clean test` on Windows with JDK 23 (release 21) and Docker 29.3.1: 79 tests, 0 failures, 0 skipped. New tests: `MatchCalculatorTest` (7, including the 60% example and the no-skills case), `ApplicationStatusTest` (6), `PublicJobQueriesTest` (1), and `RecruitmentIntegrationTest` (11) on PostgreSQL. The integration tests cover approved-org publication, hidden drafts, suspended orgs, validation and CSRF, weighted match, filters, apply-once with a 0% match, closed and expired jobs, immutable snapshots, allowed transitions, withdrawal, cross-organization 404s for jobs, applicants, status and CV, and the assessment hooks. `RecruitmentDemoSeedIntegrationTest` has 2 tests.
- Frontend: `npm run lint` clean and `npm run build` passed on Node 22.12. `npm run test` cannot start on Node 22.12, which is below the `engines` range; all five test files fail at load, including existing ones. Run inside `node:22-alpine` (Node 22.23.5), all 37 Vitest tests passed, 11 of them new.
- Compose project `cbmim` on port 18080 with the demo seed: 7 skills and 8 jobs seeded. All 5 Playwright tests passed, including the new `recruitment-journey.spec.ts`. In that test, a recruiter is approved, publishes a job with a skill, and a student uploads a CV, sees 0% match and applies. The recruiter shortlists, and the student sees the status and timeline. A second approved organization gets "not found" for the application and 404 for its CV. `scripts/smoke-test.sh` passed. After an API restart the job, application and event counts were unchanged, and the seed created nothing new. Headless screenshots at 1280 px (light) and 375 px (dark) showed no horizontal overflow after fixing grid item widths.

**Not done or blocked:**

- Recruiter "invite to assessment" waits for Sojib's company assessments. The application side (`recordInvitation`, `recordAssessed`, `requireForInvitation`) is ready and tested.
- Verified levels stay 0 until Sojib's platform assessments write evidence. Match scores for real students are therefore 0% until then; tests insert evidence directly only as test fixtures.
- Track links in match gaps go to `/learn`, because the learning API that maps slugs to track IDs is not served yet.
- Student sign-in still lands on `/profile` (`homeFor`, owned by Akram); the dashboard is in the student menu.


## Phase 2 learning API (Sojib)

Updated 2026-12-03. Branch `feature/learning-v2`.

**Done:**

- `V2__learning_questions_progress.sql`: `tracks`, `modules`, `lessons`, `lesson_progress`, `questions` (with `explanation_md`, `purpose` PRACTICE or ASSESSMENT, private `answer_key_json`), `question_options` and `coding_cases`.
- `SkillCatalog` seeds the 7 track skills on every start, not only in demo mode, upserting by slug. `ai-ml-theory` and `backend-design` are proposed slugs until Mim confirms them. Akram's `PUT /students/me/skills` now has real skill ids.
- `LearningContentImporter` loads `demo/learning/*.yml` when `DEMO_SEED_ENABLED=true`. Tracks and lessons are upserted by slug. Questions are insert-only by slug, because attempts may refer to them. Each file loads in its own transaction, and a bad file is rolled back and logged. Assessment definitions wait for V3; their questions are stored now.
- `GET /skills`, `GET /tracks`, `GET /tracks/{id}`, `GET /lessons/{id}` for any signed-in role. `PUT /lessons/{id}/progress` for students only; it is idempotent and keeps the first completion time. Unpublished content returns 404. No answer keys in any payload.
- The lesson page shows "Mark as complete" only to students. OpenAPI and the API contract no longer mark the learning routes as planned.

**Verification:**

- `sh ./mvnw verify` on macOS with Java 21.0.8 and Docker 29.9.2: 56 tests, 0 failures, 0 skipped. `LearningIntegrationTest` (4) imports the real fixtures into PostgreSQL. It covers idempotent import with stable ids, track order and paging, lesson order and previous/next, no answer keys, idempotent progress across sessions, another student's progress, completion not creating verified skills, anonymous 401, recruiter 403 on progress, missing CSRF, validation, unknown ids and unpublished content.
- `npm ci`, `npm run lint`, `npm run test` (26 passed) and `npm run build` passed on Node 25.2.1, which is outside the `engines` range.
- Compose project `cblearn` on port 18080 with the demo seed: V1 and V2 applied, 7 skills, 5 tracks, 10 lessons and 51 questions loaded. The demo student signed in through the gateway and completed a DSA lesson. After an API restart the import added 0 questions, and the student's completion and track count were still there. Playwright: 4 passed, including the new `learning.spec.ts`; `admin-approval.spec.ts` was skipped because no admin variables were set. The stack was removed with `down -v`.

**Next:** practice API (`GET /practice/questions`, `POST /practice/questions/{id}/answer`) and the practice screen, then V3 platform assessments.

## Declared-skill editor (Akram)

Updated 2026-12-04.

- Profile page now has an "Edit self-declared skills" form. It loads `GET /skills`, groups by category, and saves the whole set with `PUT /students/me/skills`. Verified levels are never sent and are shown in a separate column.
- With an empty catalog the form shows "Skill catalog is empty". The `skills` table has no seed rows yet; the catalog seed belongs to the learning module (Sojib).
- Checks: lint clean, build passed, Vitest 29/29. Playwright against Compose: `declared-skills.spec.ts` passed with an empty catalog and again after inserting two temporary rows into the local DB (removed afterwards); full e2e suite 4 passed, 1 skipped (admin test without admin env vars).
- Also added `run.py` (PR #14): one-command launcher for all services, verified fresh `.env`, health UP, frontend 200, demo login 200 and `--stop`.

## Phase 2 practice (Sojib)

Updated 2026-12-04. Branch `feature/practice`, based on `feature/learning-v2` (PR #15).

**Done:**

- `dev` was merged into PR #15. `dev` already served `GET /skills` from Mim's `SkillController`, so the duplicate mapping was removed from `LearningController`.
- `GET /practice/questions` (filter by skill slug, paginated), `GET /practice/questions/{id}` and `POST /practice/questions/{id}/answer`, for students only.
  - Only platform PRACTICE questions are visible; assessment questions return 404.
  - Payloads never contain answer keys, explanations or hidden cases.
  - The answer returns correctness, the correct option and the explanation.
  - Practice is stateless and never creates evidence. No new migration.
- Coding questions show the prompt and sample cases with "Code execution is unavailable in this build". The answer endpoint returns 400 `UNSUPPORTED_QUESTION_KIND` for them, because the judge is not wired yet.
- `/practice` lists questions with skill filters and paging. `/practice/:questionId` handles MCQ answers with feedback, or shows the coding samples. Students get a Practice menu item and a practice link on each track page.

**Verification:**

- `sh ./mvnw verify` with Docker: 86 tests, 0 failures, 0 skipped. `PracticeIntegrationTest` (5) covers:
  - track order, filtering and paging
  - no answers in lists or detail
  - sample-only coding cases
  - correct and wrong answers with feedback
  - no evidence
  - assessment questions returning 404
  - unknown option, validation, CSRF, recruiter 403 and anonymous 401
- `npm run lint`, `npm run test` (29 passed) and `npm run build` passed.
- Compose project `cbpractice` with the demo seed: Playwright 5 passed, including the new `practice.spec.ts`. `admin-approval.spec.ts` was skipped because no admin variables were set. Screenshots of the list and a coding question were checked. The stack was removed with `down -v`.

**Next:** V3 platform assessments: start, save, submit, grade, evidence and the test workspace.

## Frontend UI, Landing, Navbar, Footer, Auth, Bangla/English i18n, and Light/Dark Mode

Updated 2026-12-03. Branch `feature/fronted-ui`.

**Done:**

- Added global `ThemeProvider` (`src/lib/theme.tsx`) and Tailwind v4 `@custom-variant dark` (`src/styles/index.css`) applying light/dark mode across every screen, persisted in `localStorage` (`cb-theme`).
- Added global `LanguageProvider` (`src/lib/i18n.tsx`) and complete `en` / `bn` dictionaries (`src/lib/translations.ts`) supporting English and Bangla across Navbar, Footer, Landing page, Login, Register, Profile, Recruiter Organization, Admin Organizations, Learning pages, guards, and error helpers.
- Built `Navbar` (`src/components/Navbar.tsx`) with brand mark (`BrandLogo`), role/section links (including `Practice` for students and `Docs`), mobile drawer, language toggle (`EN` / `বাংলা`), and theme toggle; built `Footer` (`src/components/Footer.tsx`).
- Built full Landing page (`src/app/HomePage.tsx`) with a grid-patterned mint/teal/emerald Hero, Y-axis rotating 3D vector shield (`src/components/HeroVisual.tsx`), viewport-pinned 3-step hero strip, student/recruiter workflow cards, color-coded 7 CSE tracks grid, explainable match formula card, transparency pillars, CTA banner, and live `/actuator/health` status.
- Added `/docs` route (`src/app/DocsPage.tsx`, `src/lib/docsContent.ts`) linked from Navbar and Footer covering product vision, 4-layer architecture, modular monolith packages, core MVP rules, explainable matching formula, and P1 roadmap in both English and Bangla.
- Generated `public/logo.png` and `public/favicon.svg` and wired them into `index.html` as the browser titlebar icon.
- Added `prefix` input support (`src/components/form.tsx`) and URL normalization (`src/lib/urls.ts`) for GitHub (`https://github.com/`), Portfolio (`https://`), and Organization Website fields.
- Redesigned `Navbar` as a floating pill header and `LoginPage` / `RegisterPage` with matching emerald/teal surfaces, password visibility toggle, password length indicator, and `?type=recruiter` support.

**Verification:**

- `npm run lint`: passed.
- `npm run test`: 6 test files, 31 tests passed (including `tests/unit/theme-and-i18n.test.ts` and `tests/unit/urls.test.ts`).
- `npm run build`: `tsc --noEmit` and `vite build` passed.
- Headless Chrome verification against `vite preview` (with `/actuator/health`, `/api/v1/auth/me`, and `/api/v1/students/me` stubbed in the test script) confirmed desktop, zoom-ratio strip alignment, 375px mobile layout, light/dark toggle, Bangla/English persistence, `/docs` route, `/logo.png` favicon asset, URL prefixing, and strict auth/landing selectors. Full Compose backend-backed Playwright e2e specs were not run in this session.

## Integration: recruitment, learning and the new UI (Sojib)

Updated 2026-12-04. Merged `dev` into `feature/recruitment-matching` (PR #19). Mehedi's redesigned frontend is the final UI.

- The new `Navbar` carries the student Dashboard, Learn, Practice, Jobs, Applications and Profile items and the recruiter Jobs item, with English and Bangla labels. Recruiter "Organization" matches `/recruiter` exactly.
- The full menu now shows from 1280 px (`xl`), with the hamburger menu below that. The name chip text shows from 1536 px and stays available to screen readers. No horizontal overflow at 1280, 1024 or 390 px.
- `Badge` keeps the redesigned styles and adds Mim's `info` tone.
- The skill catalog uses the agreed `ai-ml` slug. A row seeded as `ai-ml-theory` by an earlier build is renamed in place, so its id and references are kept, or removed if unused. `GET /skills` and the `Skill` schema appear once in OpenAPI.
- Learning and practice tests count tracks and questions from the imported fixtures, so new tracks do not break them.

**Verification:** `mvnw clean verify`: 89 tests, 0 failures, 0 skipped. Frontend lint, 48 Vitest tests and the build passed. Compose with the demo seed and admin variables: 7 skills, 7 tracks, 14 lessons, 67 questions and 8 jobs. Playwright 8/8 passed, including the recruitment journey and admin approval.

## Learning UI redesign and interactive labs (Sojib)

Updated 2026-12-04. Branch `feature/learning-ui`, based on `dev` at 9420dcd. Frontend only: no API, schema or backend change.

**Done:**

- Learn, Track and Lesson pages use the landing page's emerald/teal design:
  - Learn: a grid hero with stats computed from `/tracks` (tracks, lessons completed, tracks finished) and numbered, colour-coded track cards.
  - Track: a progress ring, a module timeline and "Interactive lab" badges.
  - Lesson: a reading-progress bar, a "Lesson n of m" chip and a sticky track outline on wide screens. It also has a restyled completion panel and next/previous cards that show the lesson titles.
- Six interactive labs, loaded lazily on the lesson they belong to:
  - binary search (the lesson's `first_index`)
  - BFS on an editable grid
  - CPU scheduling: FCFS, SJF and RR with a Gantt chart and a waiting-time comparison
  - subnet calculator with a same-subnet check
  - TCP three-way handshake
  - SQL WHERE/ORDER BY playground over the lesson's table
  - The logic lives in `features/learning/labs/*.ts` and matches the numbers in the lessons. Every lab is labelled as running fixed example logic in the browser. The SQL lab says "No SQL is executed"; nothing reaches the server, and no student code or SQL is executed.
- "Check your understanding" on lessons, for students only: up to three practice MCQs of the track's skill, answered inline through the stateless practice API. Nothing is stored and no evidence is created.
- Practice pages:
  - redesigned, with English and Bangla text
  - keyboard shortcuts: 1–9 choose an option and Enter checks it
  - next/previous question within the list the student came from, crossing pages, with "Question n of m"
- Feature text lives in `features/learning/text.ts` (en/bn), so the shared translations file stays as it is.

**Verification:**

- `npm run lint` passed. `npm run test`: 66 passed, including 14 lab-logic tests and the practice helper tests. `npm run build` passed, with each lab in its own chunk.
- Compose project `cbui` with the demo seed and admin variables: Playwright 8/8 passed.
  - The learning spec now checks the SQL lab and the quick-check section.
  - The practice spec checks the keyboard shortcuts and next/previous.
- Screenshots were checked in light, dark, Bangla and 390 px mobile, with no horizontal overflow at 390 px. The stack was removed with `down -v`.
- The backend is unchanged, so `mvnw verify` was not rerun.

**Next:** V3 platform assessments: start, save, submit, grade, evidence and the test workspace.
