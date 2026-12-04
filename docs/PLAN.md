# CampusBridge plan

Who owns what, how the team works, what is left and which proposals are still open. [ARCHITECTURE.md](ARCHITECTURE.md) has the design; [STATUS.md](STATUS.md) has what is built. Hours below are elapsed time from the hackathon kickoff.

## Team and ownership

| Owner | Backend and infrastructure | Frontend, testing and delivery |
| --- | --- | --- |
| **Akram** | `identity`, `profile`, `organization`, `admin`, `common`. Sessions, CSRF, roles and membership, admin approval, private CV storage, Flyway numbering, Compose, gateway, CI, demo accounts, backup and restore | Shared routing, role guards, API client, sign-in, profile and CV, and admin approval screens. Security checks, clean startup and persistence |
| **Sojib** | `learning`, `practice`, `assessment`, `judge`. Skill catalog, content import, progress, question bank, grading, verified evidence, company test versions, invitations and attempts, `JudgePort` | Learning, labs, practice, test workspace, evidence and the recruiter test builder and results. Grading, timing, hidden answers and judge mode |
| **Mim** | `recruitment`, `matching`. Jobs, publication and search, weighted match, applications, snapshots, status history, recruiter applicant access, the application-to-invitation handoff | Dashboards, job search and detail, match breakdown, application timeline, recruiter job and applicant pages, the main Playwright journey. Leads the demo |
| **Mehedi** | — | The final UI design: landing page, Navbar and Footer, sign-in pages, `/docs`, Bangla/English and light/dark mode. Feature owners restyle their pages to match |

**Content:**
- Sojib: programming, DSA and SQL.
- Akram: networking and operating systems, plus the synthetic accounts and CVs.
- Mim: AI/ML and backend design, plus the three fictional companies and eight jobs.

**Handoffs between modules:** each module calls the others only through these services.

| From → to | Contract |
| --- | --- |
| Akram → all | `CurrentUser`, `OrganizationService.requireMember` / `requireApprovedMember`, the error shape, `CvService.openForApplication` |
| Sojib → Mim | Seven skill slugs and levels 0–3. Matching reads verified levels through `StudentSkillService`, which evidence raises |
| Mim ↔ Sojib | Invitations call `ApplicationService.requireForInvitation` and `recordInvitation`; grading calls `recordAssessed` |

## How we work

- Work on a short feature branch, open a pull request into `dev`, and merge after review and green CI. Never push straight to `dev`. Integrate every few hours.
- Akram allocates migration numbers. An applied migration is never edited.
- Keep DTOs and enums in step in [openapi.yaml](openapi.yaml) and [API.md](API.md) in the same pull request.
- Before marking anything done, run the checks in the [README](../README.md#development-checks). Run Playwright against Compose with the demo seed and admin variables. Record the commands and the actual results in [STATUS.md](STATUS.md). If a check could not run, say so.
- Never add billing details or paid resources, and never deploy without agreement.

## Phases and gates

| Phase | Hours | Gate | State |
| --- | ---: | --- | --- |
| 0 Contracts and scaffold | 0–2 | Agreed scope, routes, IDs, enums and owners; Compose healthy | Done |
| 1 Access | 2–8 | Sign-in, roles, admin approval, cross-org denial, private CVs | Done |
| 2 Learning and jobs | 8–16 | Lesson progress persists; an approved organization's job appears in search | Done |
| 3 Tests → evidence → match → apply | 16–24 | A real test pass changes the verified level and the match; apply once | Done (platform tests in V3) |
| 4 Company tests and judge decision | 24–32 | Recruiter invites, student completes a timed test, recruiter sees the grade; judge decided | **Pending**. Python 3, Java and JavaScript practice can use a verified private judge. Timed coding tests are disabled |
| 5 Hardening | 32–40 | Negative tests, responsive and empty states, restart persistence | Ongoing per feature |
| 6 Demo packaging | 40–46 | Clean-clone run, demo seed, rehearsed script, fallback recording | Seed and backup done |
| 7 Freeze | 46–48 | Final build, smoke run, known limitations written down | — |

### Acceptance checklist

- [x] Student and recruiter registration, sessions, admin approval, role isolation
- [x] Student profile, private synthetic PDF CV, authorized download
- [x] Seven tracks with lessons, progress and practice feedback; interactive labs
- [x] Server-timed theory test, deterministic score, verified evidence, no answer keys exposed
- [x] Job publish, search and filters, explained match with track links
- [x] Unique application, recruiter applicant view, status visible to the student
- [ ] Company test builder, invitation, grading and authorized results
- [x] Coding workspace has sample and custom cases and explains when execution is unavailable
- [ ] Verify execution and grading against a separately hosted Judge0 CE instance
- [x] SQL taught as labelled theory
- [x] Cross-org, ownership, CV, deadline, duplicate and score tests for the built features
- [x] Clean startup, persistence after restart, resettable demo seed, backup and restore

## Remaining work

**Sojib: assessments**
1. ~~V3 migration and the platform tests from the YAML files.~~ Done.
2. ~~Platform tests: start, save, submit, expiry, grading, evidence, the workspace, the result page and `/skills`.~~ Done, with tests for saving after the deadline, a repeated start and submit, another student's attempt, missing CSRF and no answer keys in any payload.
3. Company tests and `JudgePort`.
   - ~~Backend: question authoring, publish and freeze, the invitation API (calling Mim's hooks) and restricted results.~~ Done on `feature/company-tests`.
   - ~~Tests for another organization's test.~~ Done.
   - ~~`JudgePort` with a disabled adapter, replacing the `JUDGE_AVAILABLE` constant.~~ Done.
   - ~~Screens: the recruiter test builder, the company results page and the student's invited tests.~~ Done on `feature/company-tests-ui`.
4. ~~The coding workspace with a lazy-loaded Monaco. Run and submit stay disabled, with the reason shown.~~ Done on `feature/coding-workspace`.
5. ~~A cleanup PR. It changes no behaviour.~~ Done on `chore/cleanup-shared-ui`.
   - Shared `PageHero`, `OptionList` and `ButtonLink` components, and a hook for the 1–9 answer keys.
   - Remove stale `.gitkeep` files and empty folders.
6. ~~Propose whether learning content and platform tests load without the demo seed, for the team to decide.~~ Written: [proposals/content-without-demo-seed.md](proposals/content-without-demo-seed.md). Waiting for the team's decision.
7. ~~Zero-to-job-ready content for programming, DSA and SQL: 20–22 lessons each, about 45 practice questions each and platform tests for levels 1, 2 and 3.~~ Done on `feature/zero-to-hero-content`. The importer accepts an `assessments` list (one test per level); the other four tracks can use the same format.

**Mim**
- The "Invite to test" button and form on the recruiter applicant page, and the invitation status in the student's application timeline. The invitation API is ready: `GET /organizations/{orgId}/assessments` for the published tests, `POST …/assessments/{testId}/invitations` to invite, and `GET /organizations/{orgId}/applications/{applicationId}/invitations` for the applicant page (see API.md, Company tests).
  - Split agreed on 2026-12-04: Sojib builds the test builder, the company results page and the student's test. Mim builds the invite entry point on the applicant page and the timeline.
- Issue #20: job search considers only the newest 500 candidates (`PublicJobQueries.MAX_CANDIDATES`). Filter, sort and count over all eligible jobs.
- Point match-gap links at the matching track. `GET /tracks` now returns each track's id and slug, and the track slug equals the skill slug. Today the links go to `/learn`.

**Akram**
- Student sign-in lands on `/profile` (`homeFor`). Decide whether it should go to `/dashboard`.
- Final security, restart, backup and clean-clone checks.

**Everyone, before the demo:** the full journey in Playwright, the demo rehearsal and the known-limitations list in STATUS. Mim leads the rehearsal and records the fallback run.

**Cut order if time runs short:**
1. Optional UI extras such as the skill radar and the what-if match.
2. Company coding questions; company tests stay theory-only.
3. Admin polish.

Never cut auth and ownership checks, real grading, timer enforcement, hidden-answer protection, matching, applications or the invitation flow.

## Open proposals

These come from the December 1 proposal and the lane plan. None of them is built or agreed yet. Each needs team agreement before work starts.

| Proposal | Note |
| --- | --- |
| Role templates and a student target role, with a gap view | `role_templates` tables, `GET /roles`, `GET /students/me/gap` |
| Level ladder: L1 for all seven skills, L2 for programming, SQL and DSA; the level is the highest pass | Content today has L1 tests only |
| Shuffled question order on platform retakes | The cooldown and best-pass rule are built (ARCHITECTURE §6); shuffling is not |
| "Tested · L2 · 83% · date" wording in the UI for verified skills | API keeps the name `verified` |
| Applicant list sortable by match, test score or recency | CGPA is already excluded |
| Fully blind first screen that also hides names | Open question |
| Deriving the verified level only from `skill_evidence` | Today it is stored in `student_skills`, and `skill_evidence` is the record (see ARCHITECTURE §11) |
| Loading catalog content in every profile, separate from demo data | Today content loads with the demo seed only. Written up with a recommendation in [proposals/content-without-demo-seed.md](proposals/content-without-demo-seed.md) |
| springdoc-generated OpenAPI and `openapi-typescript` types; `.nvmrc` | OpenAPI is hand-written today |
| Skill radar (verified vs declared) on `/skills`; a labelled "what-if" match projection on job detail | `/skills` exists with cards; the what-if needs Mim |
| Company result visibility: score only, or score and answers? | Decide before building company results |
