# 🎓 CampusBridge – Learn. Prove. Get hired.

<p align="center">
  <img src="./frontend/public/logo.png" alt="CampusBridge Logo" width="150" height="150"/>
  <br>
  <strong>CampusBridge – Learn. Prove. Get hired.</strong>
</p>


<div align="center">

A bridge from campus to career for CSE students in Bangladesh, built by **Team Setu** (*setu* / সেতু means "bridge").

![Java 21](https://img.shields.io/badge/Java-21-orange)
![Spring Boot 3.5](https://img.shields.io/badge/Spring%20Boot-3.5-6DB33F)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-336791)
![Docker Compose](https://img.shields.io/badge/runs%20on-Docker%20Compose-2496ED)

</div>

---

## About

Many CSE graduates are not job-ready. Employers cannot trust CGPA or self-claimed skills, and students do not know what to learn next.

CampusBridge connects learning, skill tests and hiring in one product:

1. **Learn:** seven practical CSE tracks with short lessons, interactive labs and practice questions with instant feedback.
2. **Prove:** timed tests that the server grades. A pass turns into verified skill evidence.
3. **Get hired:** every job shows an explained match based only on verified skills, with the missing skills and the lessons that close the gap. Students apply with a private CV and follow each status change.

Recruiters from admin-approved organizations publish jobs, review applicants and decide. The match is advice only; people make every hiring decision.

It is a 48-hour hackathon MVP, not a production service. The UI is in English and Bangla, with light and dark themes. It needs no paid APIs and runs fully on one machine.

## Architecture

![CampusBridge architecture](docs/images/architecture.svg)

- **One modular monolith and one database.** Feature packages call each other only through services, which keeps transactions and local startup simple. There are no microservices, brokers or caches.
- **One origin.** The Nginx gateway serves the React build and proxies `/api`. Sign-in uses a session cookie with CSRF protection; no token is kept in browser storage.
- **Private by default.** PostgreSQL and the CV volume sit on private Docker networks. Only the gateway is published, on loopback.
- **Code judge.** `JudgePort` keeps code execution behind a separate, isolated host. It stays disabled until that host is verified safe.

The diagram source is [architecture.mmd](docs/images/architecture.mmd). [ARCHITECTURE.md](docs/ARCHITECTURE.md) has the data model, domain rules and security design.

## Features

**Students**
- Profile and private PDF CVs, which only the student and organizations they apply to can open
- Seven tracks: programming, data structures and algorithms, SQL and databases, networking, operating systems, AI/ML theory and backend design
- Interactive labs and practice questions with explanations
- Timed platform tests with a server-controlled timer and server grading. Answer keys never reach the browser
- Self-declared skills kept separate from verified skills
- Job search with filters and an explained match, and an application timeline

**Recruiters**
- Organization registration and admin approval
- Create, publish and close jobs with required and preferred skills
- Review applicants, their verified skills and their submitted CV, then shortlist or reject
- Other organizations' jobs, applicants and CVs are not found

**Admin**
- Approve, reject or suspend organizations

**Matching:** `score = 100 × Σ(weight × min(verified ÷ needed, 1)) ÷ Σ weight`, with required skills weighted 2 and preferred skills 1. It never uses CGPA, university name or demographics.

**Coding practice:** choose Python 3, Java or JavaScript in Monaco, run samples or your own inputs, and submit against official cases. The demo seed includes stored reference output for public samples. When the judge is unavailable, use **Compare output** to check pasted output against a sample or custom case. Live runs require a verified private Judge0 CE instance. [Enable the practice judge](docs/ARCHITECTURE.md#enable-a-private-practice-judge)

## Tech stack

| Area | Tools |
| --- | --- |
| Backend | Java 21, Spring Boot 3.5, Spring Security, Spring Data JPA, Flyway, Maven Wrapper |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query |
| Database and storage | PostgreSQL 17, private CV volume behind `StoragePort` |
| Ops | Docker Compose, Nginx, GitHub Actions |
| Tests | JUnit 5, MockMvc, Testcontainers, Vitest, Playwright |

## Quick start

Install Docker with Compose and Python 3.8 or newer. From the repository root, start CampusBridge on Windows, macOS, or Linux.

```bash
python run.py
```

The first run creates a local `.env` with generated credentials and builds the container images. Open the address printed at startup, which defaults to <http://127.0.0.1:8080>. Sign in as the administrator using `CAMPUSBRIDGE_ADMIN_EMAIL` and `CAMPUSBRIDGE_ADMIN_PASSWORD` from `.env`.

| Command | Purpose |
| --- | --- |
| `python run.py --demo` | Start with synthetic accounts, learning content, and jobs |
| `python run.py --logs` | Start the stack and follow its logs |
| `python run.py --stop` | Stop the stack and retain the database and CV volumes |

To run Compose directly, copy [`.env.example`](.env.example) to `.env`, set the local credentials, and run `docker compose up --build --wait`. Windows users can also use [`scripts/run.ps1`](scripts/run.ps1).

For a hosted demo, follow the [Vercel and Render deployment guide](docs/DEPLOYMENT.md). It covers frontend-first deployment, Neon, private CV storage in MongoDB Atlas, and the one-time seed.

## Demo sign-in

Run `python run.py --demo` to enable the demo seed. All demo accounts are fictional, use `DEMO_PASSWORD` from `.env`, and are intended for local use.

| Email | Role | Demo data |
| --- | --- | --- |
| `nadia@demo.campusbridge.local`<br>`tanvir@demo.campusbridge.local`<br>`farhana@demo.campusbridge.local` | Student | Completed profiles with synthetic PDF CVs |
| `hr.lumen@demo.campusbridge.local`<br>`hr.padma@demo.campusbridge.local`<br>`hr.meghna@demo.campusbridge.local` | Recruiter | Approved organizations with published jobs |
| `hr.pending@demo.campusbridge.local` | Recruiter | Organization awaiting admin approval |

Follow the student and recruiter walkthroughs in the [demo guide](docs/DEMO.md).

## Development checks

Use Java 21, Node.js 22.13 or newer within the 22.x series (or Node.js 24), and Docker for the PostgreSQL integration tests. Run the checks from the repository root in Bash. On Windows, you can use Git Bash or run the equivalent commands with `mvnw.cmd` and `npm.cmd`.

```bash
(cd backend && sh ./mvnw clean verify)
(cd frontend && npm ci && npm run lint && npm run test && npm run build)
```

Start the stack in demo mode before running the smoke and Playwright checks.

```bash
bash scripts/smoke-test.sh
(cd frontend && npx playwright install chromium && npm run test:e2e)
```

- Set `CAMPUSBRIDGE_BASE_URL` to point Playwright at a different gateway.
- Set `CAMPUSBRIDGE_E2E_ADMIN_EMAIL` and `CAMPUSBRIDGE_E2E_ADMIN_PASSWORD` to include the admin test.
- For a frontend-only development server, run `npm run dev` from `frontend/`. It proxies API requests to `http://localhost:8080` by default. Set `CAMPUSBRIDGE_API_URL` to use a different address.

## Backup and restore

With the Compose stack running, back up both PostgreSQL and the CV volume. Store the files together in a private location because they can contain student data.

```bash
bash scripts/backup.sh > campusbridge.dump
bash scripts/backup-cvs.sh > campusbridge-cvs.tar
```

Pause application traffic before restoring. The database restore replaces existing data, and the CV restore overwrites files with matching paths.

```bash
bash scripts/restore.sh < campusbridge.dump
bash scripts/restore-cvs.sh < campusbridge-cvs.tar
docker compose restart api
```

## Releases and container images

Work on a feature branch and open a pull request into `dev`. To release, fast-forward `main` to the tested `dev` commit so both branches point to the same SHA. The release workflow publishes numbered tags such as `CampusBridge-1.0` and `CampusBridge-2.0`, along with release notes. [Release workflow](.github/workflows/release.yml)

The Docker workflow builds both images from the release tag and publishes them to GitHub Container Registry. Use an authorized account to pull private images. To retry publication, run the workflow with the existing release tag. [Docker image workflow](.github/workflows/docker-release.yml)

| CampusBridge 1.0 | Container image |
| --- | --- |
| Frontend | `ghcr.io/hasanmehediii/campusbridge-frontend:1.0` |
| Backend | `ghcr.io/hasanmehediii/campusbridge-backend:1.0` |

## Documentation

| Reference | Contents |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | System design, data model, and access controls |
| [API reference](docs/API.md) and [OpenAPI specification](docs/openapi.yaml) | REST endpoints, authentication, and request and response schemas |
| [Demo guide](docs/DEMO.md) | Student, recruiter, and administrator walkthroughs |
| [Demo content format](backend/src/main/resources/demo/README.md) | Authoring lessons, questions, and tests |
| [Contributor guidelines](AGENTS.md) | Repository conventions and verification requirements |

## Team Setu

| Member | Role | Contributions |
| --- | --- | --- |
| **Jubayer Ahmed Sojib** | Team lead | Learning, practice, assessments, code judge integration, and programming, DSA, and SQL content |
| **Mehedi Hasan** | Member | UI design, landing page, navigation, sign-in, English and Bangla localization, and light and dark themes |
| **Md. Akram Khan** | Member | Identity, profiles, organizations, admin, private CVs, infrastructure, demo data, and networking and operating systems content |
| **Suraya Jannat Mim** | Member | Jobs, matching, applications, recruiter screens, AI/ML and backend design content, and demo presentation |
