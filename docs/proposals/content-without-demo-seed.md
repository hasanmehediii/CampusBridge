# Proposal: load learning content without the demo seed

Status: **proposed**, for the team to decide. Owner: Sojib. Date: 2026-12-04.

## Problem

One flag, `DEMO_SEED_ENABLED`, controls three different kinds of data:

| What | Loaded by | Kind |
| --- | --- | --- |
| 7 tracks, 72 lessons, 251 practice and test questions, 13 published platform tests | `LearningContentSeedRunner` → `LearningContentImporter` (`demo/learning/*.yml`) | Product content: the curriculum itself |
| Demo student, recruiter and admin accounts with `DEMO_PASSWORD` | `admin.DemoSeedRunner` | Demo data |
| Demo organizations and 8 demo jobs | `recruitment.RecruitmentDemoSeed` | Demo data |

With the flag off (the default in `.env.example`), a fresh install has the 7 skills but no lessons, no practice and no platform tests. A real student can register but cannot earn verified evidence, so every job match stays at 0%. The MVP journey ("learns and completes a real graded theory assessment, sees verified evidence and an explainable job match") then depends on switching on fake accounts and fake jobs.

## Options

**A. Keep it as it is.** No work. Every real install needs `DEMO_SEED_ENABLED=true`, which also creates accounts with a shared password and fictional jobs. Not acceptable outside a local demo.

**B. Split the flag (recommended).**
- `CONTENT_IMPORT_ENABLED`, default `true`: imports the curriculum on every start.
- `DEMO_SEED_ENABLED`, default `false`: only the demo accounts, organizations and jobs.
- Move the files from `resources/demo/learning/` to `resources/content/learning/`, since they are curriculum, not demo data.

**C. Load content through Flyway migrations.** Rejected: every lesson edit would need a new migration, and the importer already handles content changes safely (see below).

## Why B is safe

The importer already behaves like a content loader, not a one-off seed:
- Tracks, modules and lessons are upserted by slug, so editing a lesson and restarting updates it.
- Questions and platform tests are insert-only by slug and published once, so attempts and evidence never point at changed questions. A changed test needs a new slug, as today.
- It runs in its own transaction per file and logs failures without stopping the app.

Existing databases need nothing: the next start finds every slug already present.

## Work for B (about 1–2 hours)

- `application.yml`: `campusbridge.content.import-enabled: ${CONTENT_IMPORT_ENABLED:true}`; `LearningContentSeedRunner` switches to that property.
- Move `demo/learning/*.yml` to `content/learning/` and update `LearningContentImporter.LOCATION`.
- `.env.example`, `README.md`, `demo/README.md` and ARCHITECTURE: describe the two flags.
- Frontend: the empty state on `/skills` ("Ask an admin to enable the demo content") becomes "No platform tests are loaded yet".
- Tests: an integration test that content and tests load with `DEMO_SEED_ENABLED=false`. In CI, the platform test, practice and learning Playwright specs then run without demo accounts.

## Labelling

The curriculum is original content written by the team, not synthetic records, so it is shown as CampusBridge content. Demo accounts, organizations and jobs stay marked "(Demo)", as AGENTS.md requires.

## Questions for the team

1. Agree on option B?
2. Should `CONTENT_IMPORT_ENABLED=false` stay possible (for example, for tests that want an empty catalog)? Proposed: yes.
3. Any objection to moving the files? Akram and Mim own four of the seven tracks; the move changes paths only, not content.
