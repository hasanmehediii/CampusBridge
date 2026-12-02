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

- Phase 1 starts with versioned identity, profile, and organization migrations, followed by session authentication, CSRF token handling, organization approval, and private CV upload.
- The migration and fixture directories are ready for feature slices. Demo seeding and business API routes are pending. The optional judge Compose configuration is deferred until isolated infrastructure is available.

## Team implementation plan

- The [48-hour team allocation](../team%20work%20allocation.md) assigns feature ownership, integration handoffs, verification, and demo delivery to Akram, Sojib, and Mim. Phase 1 is the next implementation step. Verification for this update covers Markdown structure and internal links.

## Demo learning content: programming, DSA, SQL (Sojib)

Updated 2026-12-02. Format and rules: [demo content README](../backend/src/main/resources/demo/README.md).

- Added original synthetic content in `backend/src/main/resources/demo/learning/`: 3 tracks, 6 lessons, 12 practice MCQs with explanations (3 labelled SQL output-prediction theory exercises), 5 Python coding prompts with sample and hidden cases, and 3 level-1 platform assessments of 6 MCQs each.
- Coding outputs come from reference solutions run locally. SQL predictions were checked against the same fixture tables in SQLite. The app never executes SQL.
- `ContentFixturesTest` validates every `demo/learning/*.yml`, including teammates' future files: structure, unique slugs, answer keys, case rules, no raw HTML and the demo counts. A deliberately broken answer key made it fail as expected.
- `sh ./mvnw clean test` on macOS with Java 21.0.8: 6 tests, 0 failures on this branch. No loader yet: seeding needs the V2/V3 migrations.
- Skill slugs `programming-fundamentals`, `dsa` and `sql` are proposed until agreed with Mim.
