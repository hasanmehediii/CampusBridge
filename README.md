# CampusBridge

CampusBridge connects practical learning, skills assessments, and recruitment for CSE students in Bangladesh.

Local startup serves the React shell and its live backend health check. The repository also includes assessment grading rules, synthetic learning content, and learning pages. The learning API and full student and recruiter workflows are pending.

| Path | Contents |
| --- | --- |
| [backend/](backend/) | Java 21 modular monolith, Spring Boot configuration, Flyway migration directory, Maven Wrapper, and tests |
| [frontend/](frontend/) | React, TypeScript, Vite, Tailwind, React Router, TanStack Query, and frontend tests |
| [infra/](infra/) | Nginx gateway and judge isolation guide |
| [scripts/](scripts/) | Windows launcher, local smoke check, and PostgreSQL backup |
| [docs/](docs/) | Build status, API contract, security decisions, and demo plan |

## Local startup

Start Docker Desktop or a local Docker Engine with Compose, then run one command from the repository root on Windows, macOS or Linux (Python 3.8+):

```bash
python run.py          # database, backend, frontend and gateway
python run.py --demo   # also create the synthetic demo accounts
python run.py --stop   # stop; PostgreSQL and CV volumes are kept
```

`run.py` creates a gitignored `.env` with generated passwords on first run and prints the URL and admin email. The first build downloads container images and dependencies. The older PowerShell launcher still works:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\run.ps1
```

The script starts React, Spring Boot, and PostgreSQL and prints the gateway URL, which defaults to <http://127.0.0.1:8080>. It creates a gitignored `.env` with a generated database password when no local password is configured. It reuses an existing `.env` and reads the configured port from Docker Compose.

On macOS or Linux, copy `.env.example` to `.env`, set `POSTGRES_PASSWORD` to a local secret, and run `docker compose up --build --wait` from the repository root.

Open the gateway URL and check for **Backend connected**. Use `docker compose down` from the repository root to stop services and keep the PostgreSQL and CV volumes.

## Demo accounts

Demo accounts are off by default. To create them, set `DEMO_SEED_ENABLED=true` in `.env` and restart. `scripts/run.ps1` generates `DEMO_PASSWORD` on its first run. Every demo account uses that password, and the bootstrap admin approves the demo organizations. All names are fictional and marked "(Demo)". Running the seed again skips existing accounts. Use it only locally, never on a public deployment.

| Email (`@demo.campusbridge.local`) | Role | Notes |
| --- | --- | --- |
| `nadia`, `tanvir`, `farhana` | Student | Profiles filled in, each with a synthetic PDF CV |
| `hr.lumen`, `hr.padma`, `hr.meghna` | Recruiter | Organization approved |
| `hr.pending` | Recruiter | Organization pending, to show admin approval |

## Development checks

Use Java 21 and Node 22.13+ or Node 24. Run each block from the repository root.

```powershell
Push-Location backend
.\mvnw.cmd verify
Pop-Location
```

```powershell
Push-Location frontend
npm.cmd ci
npm.cmd run lint
npm.cmd run test
npm.cmd run build
Pop-Location
```

Use `sh ./mvnw verify` and `npm` on macOS or Linux. Run `npm run dev` from `frontend/` for Vite development. Set `CAMPUSBRIDGE_API_URL` if the backend uses an address other than `http://localhost:8080`.

With Compose running, run `bash scripts/smoke-test.sh` from the root, or run `npx playwright install chromium` followed by `npm run test:e2e` from `frontend/`. Set `CAMPUSBRIDGE_BASE_URL` to use a different gateway address. To back up, run `bash scripts/backup.sh > campusbridge.dump` for the database and `bash scripts/backup-cvs.sh > campusbridge-cvs.tar` for the CV files. Both contain private student data, so store them privately. To restore into a running stack, run `bash scripts/restore.sh < campusbridge.dump` and `bash scripts/restore-cvs.sh < campusbridge-cvs.tar`, then `docker compose restart api`. The restore replaces the current database contents.

See the [build status](docs/BUILD_STATUS.md), [build plan](PROJECT_STRUCTURE_AND_BUILD_PLAN.md), and [system design](SYSTEM_DESIGN.md) for scope and progress.

## Releases

Promote `dev` to `main` with a GitHub pull request or a direct Git merge or fast-forward from the published `dev` branch. The [release workflow](.github/workflows/release.yml) runs on the resulting push to `main`. It publishes **CampusBridge V1**, **CampusBridge V2**, and so on, using annotated Git tags `CampusBridge-V1`, `CampusBridge-V2`, and so on.

Each release note lists the original commit IDs and subjects introduced from `dev` in that promotion. GitHub squash and rebase merges use the pull request's original `dev` history. For a direct promotion, publish `dev` first and push each promotion to `main` separately so the workflow can identify its source.
