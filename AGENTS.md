# AGENTS.md — Persistent Project Instructions

## Mission and context
CampusBridge is a 48-hour EdTech/recruitment hackathon project. It bridges the university-to-industry skills gap for CSE students through practical learning, practice, assessments, verified skill evidence, explainable job matching and company recruitment tests. It is one integrated product, not separate course and job-board demos. Initial market is Bangladesh; use English UI, support Unicode and local job locations; store times in UTC and display local time. No paid APIs, credit-card trials or mandatory cloud services.

Read `docs/ARCHITECTURE.md` for scope, architecture, data model, domain and UI rules; `docs/API.md` and `docs/openapi.yaml` for API contracts; `docs/PLAN.md` for ownership, phases, acceptance gates and remaining work. This file governs all agent work. If documents conflict, prioritize security, explicit user instructions, this file and then the architecture document; record discrepancies before changing interfaces. Do not silently change the stack or scope.

## Fixed architecture
- Java 21, Spring Boot, Spring Security, JPA, PostgreSQL, Flyway, Maven Wrapper; React/TypeScript/Vite/Tailwind/React Router/TanStack Query; Monaco editor lazy-loaded.
- Modular monolith with feature packages identity, profile, organization, learning, practice, assessment, judge, recruitment, matching, admin, common. One primary relational database. No microservices, Redis, Kafka, Kubernetes or paid AI integrations for MVP.
- REST `/api/v1`, OpenAPI contracts, DTOs, server-side validation, standard error shape. Same-origin gateway and session cookie/CSRF; never store auth tokens in localStorage. Use private storage adapter for CVs.
- JudgePort isolates arbitrary-code execution; patched Judge0 CE on separate isolated infrastructure only. If unsafe/unavailable, disable arbitrary execution, keep manual editor workflow and clearly label fixtures. Never execute student code with Runtime.exec, ProcessBuilder, shell, eval, app containers or browser JS as a substitute. Never expose hidden cases or answer keys.
- Local Compose is canonical, optional cloud preview only if free and safe. Do not add billing information or create paid resources. No dependence on external model APIs or public code execution endpoints.

## Domain rules (non-negotiable)
- Roles STUDENT, RECRUITER, ADMIN; recruiter authorization additionally requires org membership. Only admin approves organizations. Never trust role, owner ID or score from client. Cross-org reads and writes must fail.
- Student academic details and CV are private. PDF only, 5 MB, validated, private storage, authorized downloads. Application snapshots the submitted CV reference and job requirements. Seed synthetic data only.
- Seven tracks: programming, DSA, SQL, networking, OS, AI/ML theory, backend design/logic. Track → module → lesson → practice. Completion is not mastery; self-declared vs verified skills separate. Only valid platform test evidence changes verified level, not company private tests by default.
- Assessments publish immutable versions, server-controlled timer, one invitation attempt, idempotent final submission, deterministic grades. Infrastructure failure is not wrong answer. Private company results restricted to candidate and authorized org. No automatic hiring decisions.
- Jobs require approved org, published status and valid deadline. Unique application per student/job; allow applications regardless of match score. Match uses weighted verified-skill ratios from system design; no demographics/CGPA/prestige. Expose missing skills and track links.
- SQL execution never targets app database; only isolated read-only fixtures if safe. Otherwise use labeled theory exercises. Do not fake verified results.

## Engineering conventions
- Feature-first packages: controller → service → repository; DTOs at boundaries, mapping explicit, no entity serialization. Cross-module calls through services; transactions for multi-write invariants. Constructor injection; no field injection. UUID, Instant, enums, explicit constraints, indexes. Flyway is schema source of truth; no ddl-auto update; use validate. Never edit already-applied migration; add next migration.
- TypeScript strict, no `any` unless documented and unavoidable; typed API client, query keys per feature, forms with field errors; no invented endpoints. Shared components for buttons, tables, empty/error/loading states, badges and dialogs. Responsive, keyboard-accessible, consistent dark/light styling. Use actual API data; never leave placeholder numbers or dead buttons.
- Keep `.env.example` with placeholders; `.env`, CV files, credentials and generated build artifacts gitignored. No secrets, sensitive logs, raw passwords or real CVs committed. Use dependencies with compatible versions and lockfiles. Avoid broad rewrites of existing working features.
- Tests: JUnit/MockMvc, real PostgreSQL integration tests when available, Vitest, Playwright smoke. Unit-test match calculation, grading, deadlines and application transitions. Negative tests for auth, CSRF, cross-org access, duplicate apply and hidden answers. If a test cannot run, say why; never report unexecuted tests as passing.

## Agent execution protocol
1. Inspect repository and git status first; read this file and design/build plan. Do not overwrite unrelated work or revert others' changes.
2. Identify current phase and prerequisites, propose small implementation slice and impacted files. Check actual API/schema before creating new abstractions.
3. Implement backend + migrations + frontend integration for a vertical slice. Add meaningful tests and update contracts/README if changed. Use no mock data in the final core path; fixture/simulator mode must be labeled.
4. Run applicable build/lint/tests, check error output, fix regressions. Use `./mvnw test`, `npm ci`, `npm run build`, `npm run test` where applicable (from respective directories); use Windows wrappers if needed. Test local Compose and one real end-to-end journey.
5. Update `docs/STATUS.md` with phase, completed items, commands/results, blockers, next tasks and decisions. Do not mark done without evidence. Keep progress notes concise. Commit only scoped changes if asked; never push, deploy or create paid infrastructure without authorization.

## MVP definition of done
Student registers, profile and synthetic CV persist, learns and completes real graded theory assessment, sees verified evidence and explainable job match, filters jobs and applies. Approved recruiter creates/publishes job, reviews applicant, creates/invites to timed theory/coding assessment and reviews results; student sees status. Cross-organization access denied. Real coding judge is included only if verified safe; otherwise disclose limitation and retain non-executing coding practice UI. Restart retains database and CVs. All critical flows use real APIs, have usable error states and a reproducible local startup. Demo accounts and seeded content clearly identified. No claimed production readiness.

## Scope control
Prioritize end-to-end flow over feature count. P1: peer mentoring, AI recommendations/CV parsing, email, chat, gamification, video, advanced proctoring, multi-language judge, interviews, analytics and rich admin. Do not start until P0 is working. Prefer deterministic matching and original curated content over external APIs. If blocked, document the exact blocker and use a safe reduced-scope path, not a fabricated success. User decisions override working product name and UI aesthetics; architecture changes require explicit rationale.
