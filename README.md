# CampusBridge

CampusBridge connects learning, skill tests and hiring for CSE students in Bangladesh. Students learn and practise, prove skills through server-graded tests, see an explained match against each job and apply. Recruiters from approved organizations publish jobs, review applicants and screen them with their own tests.

It is a 48-hour hackathon MVP, not a production service. The UI is in English and Bangla, with light and dark themes.

**Working now:**
- sign-in and roles, with admin approval of organizations
- student profiles and private PDF CVs
- seven learning tracks with interactive labs
- practice questions with feedback
- timed platform tests that turn a pass into verified skill evidence
- job search with an explained match, applications, and recruiter applicant review

**Not built yet:**
- company tests and invitations
- the code judge, which is disabled by design

See [status](docs/STATUS.md) for details.

## Repository

| Path | Contents |
| --- | --- |
| [backend/](backend/) | Java 21 Spring Boot modular monolith, Flyway migrations, tests |
| [frontend/](frontend/) | React, TypeScript, Vite, Tailwind, React Router, TanStack Query, Vitest and Playwright |
| [infra/](infra/) | Nginx gateway |
| [scripts/](scripts/) | Smoke test, backup and restore, Windows launcher, release helper |
| [docs/](docs/) | Architecture, API, plan, status and demo guide (below) |

## Run it

You need Docker with Compose and Python 3.8+. Run from the repository root on Windows, macOS or Linux:

```bash
python run.py          # database, API, frontend and gateway
python run.py --demo   # also load the synthetic demo accounts, content and jobs
python run.py --logs   # follow the logs after starting
python run.py --stop   # stop; the database and CV volumes are kept
```

The first run creates a gitignored `.env` with generated passwords and builds the images, which takes a few minutes. It prints the URL (default <http://127.0.0.1:8080>) and the admin email. The admin and demo passwords are in `.env`.

To run without `run.py`, copy `.env.example` to `.env`, fill in the secrets and run `docker compose up --build --wait`. On Windows, `scripts/run.ps1` does the same as `run.py`.

## Demo accounts

These accounts are created only with `--demo` (`DEMO_SEED_ENABLED=true`). They all use `DEMO_PASSWORD` from `.env`. Every name is fictional and marked "(Demo)". Use them locally only.

| Email (`@demo.campusbridge.local`) | Role | Notes |
| --- | --- | --- |
| `nadia`, `tanvir`, `farhana` | Student | Profile filled in, with a synthetic PDF CV |
| `hr.lumen`, `hr.padma`, `hr.meghna` | Recruiter | Approved organization with published demo jobs |
| `hr.pending` | Recruiter | Pending organization, for showing admin approval |

The admin is `CAMPUSBRIDGE_ADMIN_EMAIL` from `.env`. Walkthroughs are in the [demo guide](docs/DEMO.md).

## Development checks

Use Java 21 and Node 22.13+ or 24. On Windows, use `mvnw.cmd` and `npm.cmd`.

```bash
(cd backend && sh ./mvnw clean verify)        # unit + PostgreSQL integration tests (needs Docker)
(cd frontend && npm ci && npm run lint && npm run test && npm run build)
```

With the stack running, run the end-to-end checks:

```bash
bash scripts/smoke-test.sh
(cd frontend && npx playwright install chromium && npm run test:e2e)
```

- Set `CAMPUSBRIDGE_BASE_URL` for a gateway other than the default.
- Set `CAMPUSBRIDGE_E2E_ADMIN_EMAIL` and `CAMPUSBRIDGE_E2E_ADMIN_PASSWORD` to include the admin test.
- For frontend development, run `npm run dev` in `frontend/`. Set `CAMPUSBRIDGE_API_URL` if the API is not on `http://localhost:8080`.

**Backup and restore.** These files contain private student data, so keep them private.

```bash
bash scripts/backup.sh > campusbridge.dump
bash scripts/backup-cvs.sh > campusbridge-cvs.tar
bash scripts/restore.sh < campusbridge.dump
bash scripts/restore-cvs.sh < campusbridge-cvs.tar
docker compose restart api
```

The restore replaces the current data.

## Documentation

| Document | Read it for |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Rules every contributor and coding agent follows |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Product scope, architecture, data model, domain rules, security, UI conventions and decisions |
| [docs/API.md](docs/API.md) | REST conventions and every endpoint ([OpenAPI](docs/openapi.yaml) has the schemas) |
| [docs/PLAN.md](docs/PLAN.md) | Team ownership, phases, remaining work and open proposals |
| [docs/STATUS.md](docs/STATUS.md) | What is built, how it was verified, and what is next |
| [docs/DEMO.md](docs/DEMO.md) | Demo walkthroughs and the five-minute pitch |
| [Demo content format](backend/src/main/resources/demo/README.md) | Writing lessons, questions and tests |

## Branches and releases

- Work on a feature branch and open a pull request into `dev`. Never push straight to `dev`.
- Promoting `dev` to `main` runs the [release workflow](.github/workflows/release.yml). It tags `CampusBridge-V1`, `CampusBridge-V2` and so on, and lists the promoted commits in the release notes.
- For a direct promotion, publish `dev` first and push each promotion to `main` separately.
