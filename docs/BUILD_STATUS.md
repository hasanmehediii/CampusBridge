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

- **Open handoff (blocks V2):** [Sojib → Akram, decisions needed before V2](handoffs/2026-12-02-sojib-to-akram.md). It covers `skills` table ownership, migration numbers, the CSRF token format, `CurrentUser` and the error shape. Agents working with Akram should raise it before changing V1 or authentication.
- Phase 1 starts with versioned identity, profile, and organization migrations, followed by session authentication, CSRF token handling, organization approval, and private CV upload.
- The migration and fixture directories are ready for feature slices. Demo seeding and business API routes are pending. The optional judge Compose configuration is deferred until isolated infrastructure is available.

## Team implementation plan

- The [48-hour team allocation](../team%20work%20allocation.md) assigns feature ownership, integration handoffs, verification, and demo delivery to Akram, Sojib, and Mim. Phase 1 is the next implementation step. Verification for this update covers Markdown structure and internal links.
