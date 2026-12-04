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

## How to run

You need **Docker** with Compose and **Python 3.8+**. From the repository root, on Windows, macOS or Linux:

```bash
python run.py          # database, API, frontend and gateway
python run.py --demo   # also load the synthetic demo accounts, content and jobs
python run.py --logs   # follow the logs after starting
python run.py --stop   # stop; the database and CV volumes are kept
```

Then open the printed URL, by default <http://127.0.0.1:8080>.

- The first run creates a gitignored `.env` with generated passwords and builds the images. This takes a few minutes.
- The admin email is printed at startup. The admin and demo passwords are in `.env`.
- Without `run.py`: copy `.env.example` to `.env`, fill in the secrets and run `docker compose up --build --wait`. On Windows, `scripts/run.ps1` does the same as `run.py`.

## Demo accounts

These accounts exist only after `python run.py --demo` (`DEMO_SEED_ENABLED=true`). They all use `DEMO_PASSWORD` from `.env`. Every name is fictional and marked "(Demo)". Use them locally only.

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

**Backup and restore.** These files contain private student data, so keep them private. The restore replaces the current data.

```bash
bash scripts/backup.sh > campusbridge.dump
bash scripts/backup-cvs.sh > campusbridge-cvs.tar
bash scripts/restore.sh < campusbridge.dump
bash scripts/restore-cvs.sh < campusbridge-cvs.tar
docker compose restart api
```

## Future scope

| Stage | Plan |
| --- | --- |
| **Next** | Company tests: recruiters build timed tests, invite applicants and review the grades |
| **Launch** | A pilot with CSE departments and partner companies in Bangladesh |
| **Business** | Free for students, with paid hiring and test tools for companies |
| **Grow** | More tracks and departments, a safe isolated code judge, and a mobile app |
| **Later** | Peer mentoring, CV parsing, email notifications and interviews |

## Team

**Team Setu**

| Member | Role | Owns |
| --- | --- | --- |
| **Jubayer Ahmed Sojib** | Team leader | Learning, practice, assessments and the judge. Programming, DSA and SQL content |
| **Mehedi Hasan** | Member | UI design: landing page, navigation, sign-in pages, Bangla/English and light/dark mode |
| **Md. Akram Khan** | Member | Identity, profiles, organizations, admin, private CVs, Compose, CI, demo data, backup and restore. Networking and OS content |
| **Suraya Jannat Mim** | Member | Jobs, matching, applications and recruiter screens. AI/ML and backend design content. Leads the demo |

## Documentation

| Document | Read it for |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Rules every contributor and coding agent follows |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Product scope, architecture, data model, domain rules, security and UI conventions |
| [docs/API.md](docs/API.md) | REST conventions and every endpoint ([OpenAPI](docs/openapi.yaml) has the schemas) |
| [docs/PLAN.md](docs/PLAN.md) | Team ownership, phases, remaining work and open proposals |
| [docs/STATUS.md](docs/STATUS.md) | What is built, how it was verified, and what is next |
| [docs/DEMO.md](docs/DEMO.md) | Demo walkthroughs and the five-minute pitch |
| [Demo content format](backend/src/main/resources/demo/README.md) | Writing lessons, questions and tests |

Work on a feature branch and open a pull request into `dev`. For a release, fast-forward `main` to the tested `dev` commit so both branches point to the same SHA. The [release workflow](.github/workflows/release.yml) publishes CampusBridge 1.0, 2.0, and so on using Git tags `CampusBridge-1.0`, `CampusBridge-2.0`, and the corresponding release notes.

The [Docker image workflow](.github/workflows/docker-release.yml) builds and publishes both images from the same release tag to GitHub Container Registry. Registry access is required to pull private images. Use the release tag as the workflow input if you need to retry an image build.

| Image | Example |
| --- | --- |
| Frontend | `ghcr.io/hasanmehediii/campusbridge-frontend:1.0` |
| Backend | `ghcr.io/hasanmehediii/campusbridge-backend:1.0` |
