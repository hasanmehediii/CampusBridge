# CampusBridge status

Updated 2026-12-19. Agents and contributors record changes and their verification here.

## Where things stand

| Area | State | Owner |
| --- | --- | --- |
| Scaffold, Compose, gateway, CI, `run.py`, release workflow | Done | Akram |
| Sign-in, sessions, CSRF, roles, admin bootstrap and approval, audit | Done | Akram |
| Student profile, private PDF CVs, declared skills, demo accounts and CVs, backup and restore | Done | Akram |
| Skill catalog, learning API, content import, lesson progress | Done | Sojib |
| Practice API and pages | MCQ feedback, Monaco drafts, sample and custom cases, and run results | Sojib |
| Learning UI redesign, six interactive labs, in-lesson quick check | Done | Sojib |
| Jobs, search, explained match, applications, recruiter review, demo jobs | Done | Mim |
| Final UI: landing page, Navbar and Footer, sign-in pages, `/docs`, Bangla/English, light/dark | Done | Mehedi |
| Grading domain rules (`GradingService`, `EvidencePolicy`, `AttemptTiming`, `OutputNormalizer`) | Done, wired into platform tests | Sojib |
| V3 platform tests, verified evidence, `/skills`, test workspace and result | Done | Sojib |
| Company tests, invitations, results | Recruiter can publish a theory test, invite from the applicant page and review the grade. The student can take the test from Applications or Skills | Sojib, Mim |
| Code judge | Python 3, Java and JavaScript practice through optional private Judge0. Live execution defaults to off | Sojib, Akram |
| Hosted demo | Deployment files prepared and hosted databases seeded. Vercel and Render deployments pending | Akram |

**Content:** 7 skills, 7 tracks, 72 lessons and 251 questions (145 practice, 106 in 13 platform tests), plus 8 demo jobs. Programming, DSA and SQL are full zero-to-job-ready tracks (20–22 lessons each, from first steps to interview preparation and working on a team) with platform tests for levels 1, 2 and 3. The other four tracks have 2 lessons and a level-1 test. Every test has a pass mark of 70%.

**Curriculum verification** (on `feature/zero-to-hero-content`):
- `sh ./mvnw clean verify`: 100 tests, 0 failures, 0 skipped, including Testcontainers PostgreSQL. New: a level-2 pass raises the verified level to 2 and a later level-1 pass does not lower it.
- Frontend: lint passed, 86 Vitest tests passed, and the build passed.
- Compose with the demo seed and admin variables: the import loaded 7 files, 72 lessons and 251 questions with 0 failures, and Playwright 11/11 passed (foundation, sign-up with profile and CV, a wrong password, admin approval, declared skills, learning with the SQL lab and quick check, practice, the coding workspace, the SQL platform test to verified evidence, the recruitment journey with cross-org denial, and company tests).
- Content checks: every coding case output was generated and re-checked by running a reference solution, every predict-the-output question and shown lesson output was run in Python, and every SQL output-prediction answer was run in SQLite against the lesson tables.

## Known limitations

- Networking, operating systems, AI/ML and backend design have only a level-1 test, so a job asking for level 2 or 3 in those skills stays a gap. Programming, DSA and SQL can be verified up to level 3.
- The cloud profile imports platform tests and learning content by default. Local Compose loads them with `DEMO_SEED_ENABLED=true`.
- Results show the score only, by design. Retakes keep the same question order.
- Company tests support multiple-choice questions.
- Coding practice requires a verified, separately hosted Judge0 CE instance for live runs. Drafts and test cases are available with execution off. SQL remains theory-only.
- The login rate limiter is in memory and resets on restart. CVs have no malware scan; use synthetic CVs only.
- Match-gap links go to `/learn`, not the specific track. Student sign-in lands on `/profile`.

## Next

Publish the hosted demo by following the [frontend-first deployment guide](DEPLOYMENT.md). The team still needs to decide whether to [load content by default in local Compose](proposals/content-without-demo-seed.md). See [remaining work](PLAN.md#remaining-work) for feature tasks.

For coding practice, verify the private judge host, then run sample, custom and official-case checks in each runtime against that instance. [Judge setup](ARCHITECTURE.md#enable-a-private-practice-judge)

## History

Newest first. Each entry gives the date, branch or PR, owner, what landed and how it was verified.

- **2026-12-19 · Phase 5 job search hardening and release integration.** PR #38 fixes issue #20 by filtering, ranking, counting and paging all eligible jobs in PostgreSQL. PR #35 integrates the interactive landing badge with the current logo. The fix branch also incorporates the existing showcase commit from `main` so promotion can fast-forward.
  - `mvnw.cmd --batch-mode verify` passed 118 tests with real PostgreSQL and no skips. The new regression covers 503 eligible jobs, match filtering and score rounding, closing-soon ordering, deep pages and exact totals for empty pages. `npm ci`, lint, build and all 89 Vitest tests passed.
  - `docker compose up --build --wait`, `bash scripts/smoke-test.sh` and `npm run test:e2e -- --workers=2` passed all 12 Playwright tests against local Compose. A separate Chromium check verified both badge faces, the keyboard flip and the layout at 390 pixels.

- **2026-12-19 · Phase 4 company test invitations.** Recruiters can choose a published test and set a start deadline on the applicant page. The deadline defaults to three days ahead and is shown in local time. Students can start or resume the test and view their own result alongside the matching application timeline. The student invitation response includes the application ID for this link.
  - `mvnw.cmd test` passed all 117 tests with Testcontainers PostgreSQL. `npm ci`, frontend build, lint and all 89 Vitest tests passed. OpenAPI YAML parsed without duplicate keys.
  - `docker compose up --build --wait` started a fresh stack with synthetic accounts. `npm run test:e2e -- --workers=2` passed all 12 Playwright smoke tests, including expiry validation, invitation from the applicant page, the timed attempt, grading, visibility for both roles and denial to a second organization.

- **2026-12-15 · Hackathon showcase video.** Exported the animated project advertisement to `dist/campusbridge-ad/CampusBridge-180s-1080p60.mp4`. It covers the skills gap, student and recruiter journeys, the local architecture, the optional code judge, and roadmap ideas. The product sequences are illustrations, with English narration, captions, and a music bed.
  - Reviewed all 12 scenes. FFmpeg decoded the final video and stereo audio without errors. Verified a 180.000-second movie duration and 10,800 frames at 1920 × 1080 and 60 fps.
  - Exported `CampusBridge-180s-1080p60-No-Subtitles.mp4` alongside the original. Verified the same duration, frame count, and audio stream. The original file hash still matches.
  - Added a 3840 × 2160 YouTube thumbnail and upload copy under `dist/campusbridge-ad/`. Checked thumbnail legibility at preview size and verified all 10 chapter timestamps against the final cut.
  - Created `CampusBridge-YouTube-Thumbnail-Collage.jpg` from the supplied style references, using screenshots of the CampusBridge frontend, the project logo, and an original illustrated student. Verified the 3840 × 2160 export and checked the wordmark at preview size.

- **2026-12-05 · Hosted demo setup.** Added Vercel rewrites, a Render Free Blueprint in Singapore, and a private MongoDB Atlas CV adapter. Flyway uses the direct Neon endpoint, and the app uses the pooled endpoint. Cloud learning content loads independently from the fictional demo accounts. A one-time PowerShell seed keeps demo credentials in `.env.cloud-seed.local`.
  - The hosted seed imported 7 tracks, 72 lessons and 251 questions, including 145 practice questions and 13 published platform tests. Read-only queries confirmed 7 fictional accounts and 8 published demo jobs. All three Atlas PDF sizes and SHA-256 hashes matched their Postgres metadata.
  - A loopback smoke test of the packaged `cloud` profile applied V7 to hosted Postgres and passed readiness, secure session cookie, CSRF, demo sign-in, catalog, jobs, and authorized Atlas PDF download checks. Vercel and Render deployment checks remain pending until the site is published.
  - `mvnw.cmd clean verify` passed 117 tests with no skips using Testcontainers PostgreSQL. `npm ci`, frontend build, lint, and 89 Vitest tests passed. Render and OpenAPI YAML validation passed. Vercel config checks covered standalone, API-linked, and invalid-origin cases. The final Docker image started in local Compose, applied V7, and imported the content with zero failures. Local demo Compose passed all 12 Playwright smoke tests.

- **2026-12-05 · README refresh.** Kept the existing introduction, architecture, features, and tech stack. Reworked the setup, demo sign-in, verification, backup, release, and team sections, and removed the roadmap from the README.
  - Verified the original opening against Git, checked all local Markdown links and the logo path, and ran `git diff --check`. Documentation only.

- **2026-12-05 · CampusBridge 1.0 release preparation.** Dev-to-main promotions publish numbered GitHub releases with notes, starting at `CampusBridge-1.0`. A separate workflow builds and publishes frontend and backend images from each release tag to GitHub Container Registry.
  - `bash -n` and workflow YAML validation passed. Temporary Git repositories verified the first and second release tags, notes, repeat runs, and skipping a `main` push unrelated to `dev`. GitHub Actions runs CI and publishes the release and images on promotion.

- **2026-12-05 · Coding practice demo seed.** Restored the regular Java and Python editor labels. V6 stores 20 private Python references and 99 fixture outputs. Existing questions and cases keep their IDs. The practice page labels the 40 public outputs as seeded examples.
  - Ran each authored reference offline against every case with zero output mismatches. Maven passed 116 tests, Vitest passed 89, and Playwright passed 12. Lint, Compose builds and OpenAPI parsing passed.
  - Applied V6 to the existing local PostgreSQL database. The importer reported zero failed files and zero new questions. The database retained nine users and one attempt. Chrome verified the labeled Digit sum chain output and checked all 20 coding question payloads for the 40 public results.

- **2026-12-05 · Coding practice availability labels.** The workspace flags Java and Python execution as coming soon when those runtimes are absent. The disconnected message points to the private judge requirement and the manual output check.
  - The gateway build, lint, 89 Vitest tests and three practice Playwright tests passed. Browser fixtures covered a JavaScript-only judge, with Java and Python flagged and JavaScript routed to the code-run endpoint. The live local API still has no judge URL or token.

- **2026-12-05 · Hackathon walkthrough without a judge.** Added the rehearsal path in `docs/DEMO.md`. Chrome verified manual comparison on local Compose. On a separate seeded Compose stack, a fresh synthetic student earned Verified SQL Level 1 from a real timed assessment, and the Junior Backend Engineer job match moved from 0% to 20%. Live code execution remains unavailable on the demo machine.

- **2026-12-05 · Phase 4 coding practice languages.** Added Python 3, Java and JavaScript to practice at the user's request. Monaco uses separate starters and browser drafts per language. Each language uses the same case set through the existing private Judge0 adapter, which checks the advertised runtimes and resource caps. The API retains the existing default when a caller omits the language.
  - `mvnw.cmd --batch-mode test` passed 115 tests, including PostgreSQL integration and Judge0 HTTP fixtures. Frontend lint, the Compose builds, 89 Vitest tests, 12 Playwright tests and OpenAPI parsing passed. The local stack still has no configured private judge, so live execution in all three languages remains unverified.

- **2026-12-04 · Phase 4 manual practice output check.** When the judge is unavailable, students can compare pasted output with the expected text from a public sample or a custom case. The comparison stays in the browser and follows the judge's whitespace rules. Live code execution still requires a verified private Judge0 host.
  - Frontend lint, the Compose production build, 89 Vitest tests and 12 Playwright tests passed. Browser checks covered matching and differing output, custom cases and the manual option after an infrastructure error. Manual checks sent zero judge requests.

- **2026-12-04 · Phase 5 CampusBridge branding.** The navbar, footer, sign-in panel, browser tab, and home-screen icon use `frontend/public/logo.png`. The landing-page shield shows the PNG on both rotating faces.
  - Frontend lint, production build, 87 Vitest tests, and the Playwright landing smoke test passed. Chrome confirmed both shield faces on desktop, shared branding, and reduced motion on mobile in dark mode.

- **2026-12-04 · Phase 5 practice and result screens.** The coding workspace places the problem and editor side by side on desktop. The result page separates the score and pass mark from the actions for evidence, retakes and company tests. Both screens stack on phones.
  - Frontend lint and production build passed, with 87 Vitest tests and 12 Playwright tests in Chrome against isolated Compose. Checked the coding workspace and real passed and failed platform results at 1360 px in light mode and 390 px in dark mode, including the Bangla result labels.

- **2026-12-04 · Phase 6 local demo seed.** Enabled `DEMO_SEED_ENABLED=true` in the local `.env` and ran `docker compose up -d --no-deps --no-build --wait --wait-timeout 90 api` against the existing PostgreSQL volume.
  - Startup reported 7 files and zero failures. PostgreSQL confirmed 7 published tracks, 72 lessons, 145 practice questions, 106 questions in 13 platform tests, 8 open demo jobs, 7 demo accounts and 3 synthetic CVs. The two existing accounts were present after the import.
  - Local API checks confirmed student and recruiter sign-in, lesson access, the synthetic PDF download and the seeded listings. Live coding remains disabled in this local configuration.

- **2026-12-04 · `/docs` architecture diagram.** A localized flowchart now leads the Docs page and follows a browser request through Nginx and Spring Boot to PostgreSQL and private CV storage. It marks the optional Judge0 host and uses saving a profile to explain a typical request.
  - Frontend lint, build, and all 87 Vitest tests passed. Verified the live local Compose route in Chromium on desktop and at 390 px, including Bangla and dark mode.

- **2026-12-04 · Phase 5 profile layout.** `/profile` has a student header, section links, grouped profile fields, a CV panel and skill cards that show verified and self-declared levels separately. The panels stack on phones. Profile, CV and skill APIs were reused.
  - Frontend build and lint passed, with 87 Vitest tests. Three Playwright checks passed against isolated local Compose, covering profile saves, CV upload, sign-in persistence, skill editing and mobile navigation.
  - Reviewed desktop light and mobile dark layouts with synthetic data and verified the synthetic CV download. The mobile check confirmed there was no horizontal overflow at 390 px.

- **2026-12-04 · Phase 4 Python coding practice.** The Monaco workspace runs built-in or custom tests through the optional `JudgePort` adapter and shows case output and diagnostics. Official grading uses hidden cases and returns public sample details and an overall pass or fail. The practice endpoint waits for a bounded result and reuses the existing case schema.
  - `mvnw.cmd test` passed all 108 tests, including Testcontainers PostgreSQL, role and CSRF checks, hidden-case filtering and Judge0 protocol fixtures.
  - `npm ci`, `npm run build`, `npm run lint` and `npm run test` passed. Vitest ran 87 tests. The OpenAPI YAML parsed successfully.
  - A separate local Compose project built and started with synthetic seed data. `npm run test:e2e -- practice.spec.ts --workers=1` passed all three tests, covering MCQ feedback, custom cases across reload and result and error rendering with judge-response fixtures.
  - No verified Judge0 host or credentials were configured, so live Python execution remains unverified.

- **2026-12-04 · `chore/cleanup-shared-ui` (Sojib).** No behaviour change.
  - Shared `PageHero` (practice and skills pages), `ButtonLink` (link-styled actions on the skills, invitation and result views), `OptionList` (numbered options in practice and the test workspace) and the `useAnswerKeys` hook for the 1–9 keys, which also holds `optionForKey`.
  - Removed 16 stale `.gitkeep` files and the empty `common` and `config` backend test folders.
  - Verified: frontend lint, 86 Vitest tests and the build passed; `sh ./mvnw clean verify` 98 tests, 0 failures, 0 skipped; Compose (isolated project) and Playwright 11/11 passed, including the keyboard shortcuts in practice and the test workspace.

- **2026-12-04 · `feature/coding-workspace` (Sojib).**
  - Coding practice questions open a Monaco editor (Python highlighting), with run and submit disabled and the reason shown. Drafts are kept per question in the browser's local storage; code is never sent to the server. A plain textarea stands in if the editor chunk fails to load.
  - Monaco 0.53.0 is bundled (no CDN) and lazy-loaded: its chunk (~650 kB gzip) and worker load only on a coding question; the main bundle is unchanged. 0.53.0 was chosen because 0.54+ pulls a `dompurify` with open advisories; `npm audit` reports 0 vulnerabilities.
  - Verified: frontend lint, 86 Vitest tests (5 new) and the build passed. Compose (isolated project with the demo seed and an admin) and Playwright 11/11 passed, including a new practice spec: the editor loads, run and submit are disabled, a draft survives a reload and is cleared, and no request leaves the app's origin.

- **2026-12-04 · `feature/company-tests-ui` (Sojib).**
  - Recruiter: `/recruiter/tests` list, a test builder (settings, multiple-choice questions with the correct option, reorder, publish and freeze), a read-only published view with the key, and `/recruiter/tests/:testId/results`. A "Tests" link in the recruiter navbar.
  - Student: a "Company test invitations" section on `/skills` (start before expiry, one attempt, own score), and a company result page without evidence or retake text. Grading also refreshes the student's applications.
  - Hooks for Mim: `useInviteToTest` and `useApplicationInvitations` in `features/recruiter/tests/api.ts`.
  - Verified: frontend lint, 81 Vitest tests (8 new) and the build passed. Compose (isolated project with the demo seed and an admin) and Playwright 10/10 passed, including the new `company-test.spec.ts`: build and publish a test, apply, invite (through the API until the invite button lands), take it, see the result on both sides, and a rival organization gets 404.

- **2026-12-04 · `feature/company-tests` (Sojib).**
  - Company tests backend: draft, multiple-choice questions, publish and freeze, invitations tied to applications, one attempt per invitation with expiry, and results for the owning organization only. Grading an invited attempt marks the invitation GRADED and moves the application to ASSESSED; it never creates evidence.
  - Student: `GET /students/me/invitations`; invited company tests start through the existing attempt routes.
  - `JudgePort` with a `DisabledJudge` adapter replaces the `JUDGE_AVAILABLE` constant.
  - V5 adds the invitation → application foreign key and an index for the results list.
  - Questions are authored inside the draft (`PUT …/questions`) instead of a separate `POST /organizations/{orgId}/questions`; recorded in API.md.
  - Verified: `sh ./mvnw clean verify` 98 tests, 0 failures, 0 skipped (new `CompanyTestIntegrationTest`: full flow, cross-org and uninvited 404s, pending org 403, missing CSRF, no answer keys to students, expiry). Frontend lint, 73 Vitest tests and the build passed. Compose and Playwright were not run for this change.

- **2026-12-04 · `ci/run-full-e2e` (Sojib).**
  - Before this, the CI smoke job started Compose without the demo seed or an admin, so Playwright ran 4 specs and skipped 5: learning, practice, platform tests, the recruitment journey and admin approval. The smoke job now sets CI-only demo and admin values, so all specs run.
  - Pushes run only on `dev` and `main`. Pull requests no longer run every check twice.
  - A newer push cancels the older run. Jobs have timeouts. Playwright results are uploaded when the smoke job fails.

- **2026-12-04 · `docs/er-diagram` (Sojib).**
  - ARCHITECTURE §4 gets a map of all 25 tables and one ER diagram per migration (V1–V4), with columns, keys and relationships taken from the migration files.
  - Sequence diagrams for sign-in with CSRF (§3), a platform test from start to evidence (§6), and apply and review (§7). State diagrams for attempts and applications.
  - Verified: all 11 Mermaid blocks rendered with Mermaid 11 in Chromium. Application transitions were checked against `ApplicationStatus.canMoveTo`.

- **2026-12-04 · `feature/assessments-v3` (Sojib).**
  - V3 migration: `assessments`, `assessment_questions`, `assessment_invitations`, `attempts`, `answers`, `skill_evidence`. Flyway `out-of-order` is on because V4 shipped first.
  - The importer publishes the seven level-1 platform tests from the content files, once per slug.
  - API: list and detail with the student's standing, start or resume, save, idempotent submit, result and `/students/me/evidence`. A pass writes evidence and raises the verified level in the same transaction. Expired attempts are graded on access and by a one-minute sweep. A passed test is final; a failed one waits 24 hours. Results are score-only.
  - UI: `/skills`, the timed workspace with a server-corrected countdown, palette, auto-save and keys 1–4, and the result page. English and Bangla, light and dark. A Skills item in the student navbar; the navbar no longer wraps at 1280 px.
  - Verified: `mvnw clean verify` 95 tests, including `AssessmentIntegrationTest` (6): import, pass with evidence, fail with cooldown, expiry, the sweep, and denial of other students, recruiters, anonymous users, missing CSRF and bad answers. Vitest 73 passed, lint and build passed. Playwright 9/9 passed on Compose with the demo seed. Screenshots in light, dark, Bangla and 390 px showed no overflow.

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
