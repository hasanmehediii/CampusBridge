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

## Learning pages (Sojib)

Updated 2026-12-02.

- Added `/learn` (track cards with progress), `/learn/tracks/:trackId` (modules, lessons, continue button) and `/learn/lessons/:lessonId` (Markdown lesson, mark complete, previous and next). The lesson route is lazy-loaded with its Markdown renderer. Raw HTML in lessons is dropped.
- Defined the four learning endpoints and the standard error shape in `docs/openapi.yaml`, marked `x-implementation-status: planned`. The backend does not serve them yet, so the pages show the "Please sign in" error state against the real API until the learning API and auth land.
- Added a minimal typed client (`src/api/client.ts`, `errors.ts`, `csrf.ts`), shared loading, error, empty and progress components, and an app header. These are placeholders for Akram's client and Mim's shared UI to replace or restyle. The CSRF helper assumes `GET /api/v1/auth/csrf` returns Spring's `{headerName, token}`; this needs confirming.
- Added `react-markdown` 10.1.0 and `remark-gfm` 4.0.1. `npm audit` reports 0 vulnerabilities. `@tailwindcss/typography` was tried and removed because it pulled in a moderate advisory.
- `npm run lint`, `npm run test` (18 tests, 0 failures) and `npm run build` passed on macOS with Node 25.2.1, which is outside the `engines` range of Node 22 or 24. A headless Chromium check against `vite preview`, with API responses stubbed from the demo content, confirmed rendering in light, dark and 375 px views, one h1 per page, mark complete with the CSRF header, lesson navigation, the error state and the 404 page. The stubs were only for this check and are not committed. Compose and the e2e suite were not run because Docker was not running.
