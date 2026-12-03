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
| 3 Tests → evidence → match → apply | 16–24 | A real test pass changes the verified level and the match; apply once | Apply done; **tests and evidence pending (V3)** |
| 4 Company tests and judge decision | 24–32 | Recruiter invites, student completes a timed test, recruiter sees the grade; judge decided | **Pending**. Judge decided: disabled |
| 5 Hardening | 32–40 | Negative tests, responsive and empty states, restart persistence | Ongoing per feature |
| 6 Demo packaging | 40–46 | Clean-clone run, demo seed, rehearsed script, fallback recording | Seed and backup done |
| 7 Freeze | 46–48 | Final build, smoke run, known limitations written down | — |

### Acceptance checklist

- [x] Student and recruiter registration, sessions, admin approval, role isolation
- [x] Student profile, private synthetic PDF CV, authorized download
- [x] Seven tracks with lessons, progress and practice feedback; interactive labs
- [ ] Server-timed theory test, deterministic score, verified evidence, no answer keys exposed
- [x] Job publish, search and filters, explained match with track links
- [x] Unique application, recruiter applicant view, status visible to the student
- [ ] Company test builder, invitation, grading and authorized results
- [x] Coding shown with samples and a clear "execution unavailable" label (judge disabled)
- [x] SQL taught as labelled theory
- [x] Cross-org, ownership, CV, deadline, duplicate and score tests for the built features
- [x] Clean startup, persistence after restart, resettable demo seed, backup and restore

## Remaining work

**Sojib: assessments (V3), next**
1. V3 migration: `assessments`, `assessment_questions`, `assessment_invitations`, `attempts`, `answers`, `skill_evidence`. Load the platform tests that are already in the YAML files.
2. Platform tests: start, save, submit, expiry and grading, with evidence through `raiseVerifiedLevel`. Then the test workspace, the result page and `/skills`.
3. Company tests: question authoring, publish and freeze, invitations (with Mim's hooks) and restricted results. Then the recruiter builder and results screens.
4. The coding workspace with a lazy-loaded Monaco. Run and submit stay disabled, with the reason shown.
5. Tests for:
   - saving after the deadline
   - a repeated start and a repeated submit
   - another student's attempt and another organization's test
   - missing CSRF
   - the judge being disabled
   - no answer keys in any payload

**Mim**
- The recruiter "invite to test" screen and the student invitation view, once the company tests above exist. The application hooks are ready.
- Point match-gap links at the matching track. `GET /tracks` now returns each track's id and slug, and the track slug equals the skill slug. Today the links go to `/learn`.

**Akram**
- Student sign-in lands on `/profile` (`homeFor`). Decide whether it should go to `/dashboard`.
- Final security, restart, backup and clean-clone checks.

**Everyone, before the demo:** the full journey in Playwright, the demo rehearsal and the known-limitations list in STATUS.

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
| Platform retakes: 24-hour cooldown, shuffled order, best pass counts | 409 `RETAKE_COOLDOWN` with `retryAt` |
| "Tested · L2 · 83% · date" wording in the UI for verified skills | API keeps the name `verified` |
| Applicant list sortable by match, test score or recency | CGPA is already excluded |
| Fully blind first screen that also hides names | Open question |
| Deriving the verified level only from `skill_evidence` | Today it is stored in `student_skills` (see ARCHITECTURE §11) |
| Loading catalog content in every profile, separate from demo data | Today content loads with the demo seed only |
| springdoc-generated OpenAPI and `openapi-typescript` types; `.nvmrc` | OpenAPI is hand-written today |
| Skill radar (verified vs declared) on `/skills`; a labelled "what-if" match projection on job detail | The what-if needs Mim |
| Company result visibility: score only, or score and answers? | Decide before building company results |
