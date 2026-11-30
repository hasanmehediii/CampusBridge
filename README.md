# CampusBridge

CampusBridge connects practical learning, skills assessments, and recruitment for CSE students in Bangladesh.

This repository contains the Phase 0 scaffold. Local startup serves the React shell and its live backend health check. The student and recruiter workflows are scheduled in the build plan.

| Path | Contents |
| --- | --- |
| [backend/](backend/) | Java 21 modular monolith, Spring Boot configuration, Flyway migration directory, Maven Wrapper, and tests |
| [frontend/](frontend/) | React, TypeScript, Vite, Tailwind, React Router, TanStack Query, and frontend tests |
| [infra/](infra/) | Nginx gateway and judge isolation guide |
| [scripts/](scripts/) | Windows launcher, local smoke check, and PostgreSQL backup |
| [docs/](docs/) | Build status, API contract, security decisions, and demo plan |

## Local startup

Start Docker Desktop or a local Docker Engine with Compose. The first build downloads container images and dependencies. On Windows, run this from the repository root in PowerShell.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\run.ps1
```

The script starts React, Spring Boot, and PostgreSQL and prints the gateway URL, which defaults to <http://127.0.0.1:8080>. It creates a gitignored `.env` with a generated database password when no local password is configured. It reuses an existing `.env` and reads the configured port from Docker Compose.

On macOS or Linux, copy `.env.example` to `.env`, set `POSTGRES_PASSWORD` to a local secret, and run `docker compose up --build --wait` from the repository root.

Open the gateway URL and check for **Backend connected**. Use `docker compose down` from the repository root to stop services and keep the PostgreSQL and CV volumes.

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

With Compose running, run `bash scripts/smoke-test.sh` from the root, or run `npx playwright install chromium` followed by `npm run test:e2e` from `frontend/`. Set `CAMPUSBRIDGE_BASE_URL` to use a different gateway address. To export the PostgreSQL database, run `bash scripts/backup.sh > campusbridge.dump` in Bash and store the dump privately.

See the [build status](docs/BUILD_STATUS.md), [build plan](PROJECT_STRUCTURE_AND_BUILD_PLAN.md), and [system design](SYSTEM_DESIGN.md) for scope and progress.
