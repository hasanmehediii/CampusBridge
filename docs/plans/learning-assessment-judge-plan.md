# Learning, practice, assessment and judge: end-to-end plan

**Owner:** Sojib · **Packages:** `learning`, `practice`, `assessment`, `judge` · **Screens:** learning, practice, assessments, evidence, recruiter test builder and results
**Status:** Draft for team review. Section 6 adds interactive features beyond the current system design and needs team agreement before work starts.

This plan follows [SYSTEM_DESIGN.md](../../SYSTEM_DESIGN.md), the [build plan](../../PROJECT_STRUCTURE_AND_BUILD_PLAN.md) and the [team work allocation](../../team%20work%20allocation.md). Hours are elapsed time from the hackathon kickoff.

## 1. What "done" means for this lane

1. A student opens a track, reads a lesson, answers quick checks and marks the lesson complete. Progress survives reload.
2. The student practises MCQs and gets immediate feedback with an explanation.
3. The student takes a timed platform theory assessment. The server controls the timer and grades the attempt. A pass writes `skill_evidence` and raises the verified skill level.
4. Mim's matching reads that verified level, and the student's job match changes.
5. A recruiter builds a company assessment, publishes it (versions freeze) and invites an applicant. The student completes it. Only the student and that organization can see the result.
6. The coding workspace looks like VS Code. Real execution runs only through an isolated Judge0. Otherwise the workspace says clearly that execution is disabled.
7. Grading, timing, attempt and hidden-answer rules are covered by tests.

## 2. Dependencies and handoffs

| When | With | What to agree or receive | Blocks |
| --- | --- | --- | --- |
| Hour 2 | Akram | Session and CSRF behaviour, `/auth/me`, `CurrentUser`, error shape `{code,message,fieldErrors,requestId}`, UUID/UTC rules | Authenticated endpoints |
| Hour 2 | Akram | Migration numbers. V2 = learning and questions, V3 = assessments and evidence, V5 = judge | Creating migration files |
| Hour 2 | Mim | Skill slugs, levels 0–3, `evidence_at`, track links for gap recommendations | Matching and seed data |
| Hour 2 | Akram | **Where the `skills` table lives** (see the discrepancy below) | V1 and V2 |
| Hour 8 | Akram | Real login, role guards, org membership check (`OrgAuthorizationService`) | Integration against real auth |
| Hour 16 | Mim | `application_id` on invitations, and invitation and result status events | Company assessment flow |
| Hour 24 | Mim | Matching reads verified levels through my service, not my tables | Match update demo |
| Hour 32 | Akram | Judge go or no-go decision | Coding mode |

**Discrepancy to resolve at kickoff:** `student_skills` (Akram's `profile`, V1) references `skills`, but `skills` is listed under `learning` (my V2). V1 cannot reference a table that V2 creates. Proposal: create `skills` in V1 with Akram as table owner, and I own the catalog seed and the `GET /skills` endpoint. Alternatively, move `student_skills` to V2. Record the decision in `docs/BUILD_STATUS.md`.

**Verified level writes:** grading writes `skill_evidence` (mine), then calls a profile service method (Akram's) to raise `student_skills.verified_level` in the same transaction. I never write directly to Akram's table.

## 3. Data model (Flyway)

Schema comes from SYSTEM_DESIGN section 9. Each migration is reviewed before it is applied and never edited afterwards.

**V2 `learning_questions_progress`**
- `tracks`, `modules`, `lessons` (`body_md`, `position`, `published`), `lesson_progress` (unique student/lesson).
- `questions` (`owner_org_id` nullable = platform question, `kind` MCQ/CODING/SQL_PREDICT, `skill_id`, `difficulty`, `version`, `prompt`, `points`, `answer_key_json` private).
- `question_options`, `coding_cases` (`hidden`, `weight`).
- **Proposed addition:** `questions.explanation_md`. Practice feedback must explain answers, and the design has no field for it. Record this as a discrepancy.

**V3 `assessments_evidence`**
- `assessments` (`org_id` nullable, `type` PLATFORM/COMPANY, `status` DRAFT/PUBLISHED/CLOSED, `duration_seconds`, `pass_percent`, `level`, `skill_id`, `version` for optimistic locking).
- `assessment_questions` (frozen question version, points).
- `assessment_invitations` (unique assessment/student, `application_id` nullable, `expires_at`, state INVITED/STARTED/SUBMITTED/EXPIRED/GRADED).
- `attempts` (`started_at`, `deadline_at`, `state`, `score`, `submitted_at`, grader version).
- `answers` (unique attempt/question).
- `skill_evidence` (unique attempt/skill).
- Indexes: `attempts(student_id, assessment_id)`. Partial unique index for one active attempt per invitation.

**V5 `judge_and_audit`** (my part): `submissions` and `judge_jobs` (unique submission, `lease_until`, `retries`, `state`). Index `judge_jobs(state, lease_until)`.

## 4. Backend

Each package is laid out as controller → service → repository, with DTOs in `dto/`. Classes use constructor injection, and entities never go into responses.

| Package | Main classes |
| --- | --- |
| `learning` | `Skill`, `Track`, `Module`, `Lesson`, `LessonProgress`, `LearningService`, `LearningController` |
| `practice` | `Question`, `QuestionOption`, `CodingCase`, `PracticeService`, `PracticeController`, `QuestionVersioning` |
| `assessment` | `Assessment`, `AssessmentQuestion`, `Invitation`, `Attempt`, `Answer`, `SkillEvidence`, `AttemptService`, `GradingService`, `EvidenceService`, `CompanyAssessmentService`, controllers |
| `judge` | `Submission`, `JudgeJob`, `JudgePort`, `DisabledJudgeAdapter`, `Judge0Adapter`, `JudgeWorker`, `SubmissionController` |

**Endpoints** (SYSTEM_DESIGN section 10; OpenAPI schemas are added as each one lands)

| Endpoint | Rule |
| --- | --- |
| `GET /skills`, `GET /tracks`, `GET /tracks/{id}`, `GET /lessons/{id}` | Published content only. Markdown sanitised |
| `PUT /lessons/{id}/progress` | Student only, own progress, idempotent |
| `GET /practice/questions[/{id}]` | No answer key in the payload |
| `POST /practice/questions/{id}/answer` | Returns correct or incorrect plus explanation. Never creates evidence |
| `GET /assessments`, `GET /assessments/{id}` | Platform tests, plus company tests the student is invited to |
| `POST /assessments/{id}/attempts` | Server sets `started_at` and `deadline_at`. One attempt per invitation. Repeat call returns the existing attempt |
| `PUT /attempts/{id}/answers/{questionId}` | Own attempt only. Rejected after deadline (409) |
| `POST /attempts/{id}/submit` | Idempotent. Grades in one transaction and writes evidence if passed |
| `GET /attempts/{id}/result` | Student's own. Company result follows org policy |
| `POST /submissions`, `GET /submissions/{id}` | 202 + id, then poll. Own attempts only. Returns 503 with a clear code when the judge is disabled |
| `POST /organizations/{id}/questions`, `GET/POST /organizations/{id}/assessments`, `PUT …/{testId}/questions`, `POST …/{testId}/publish`, `POST …/{testId}/invitations`, `GET …/{testId}/results` | Approved org member only. Other orgs get 404. Publish freezes versions |

**Grading rules** (deterministic; `GradingService` is a pure function)
- MCQ: points if the selected option matches the key, else 0.
- Coding: points × passed case weight ÷ total case weight. Compile error = 0. `INFRA_ERROR` is ungraded and retryable, never counted as wrong.
- Percent = 100 × earned ÷ possible. Pass if percent ≥ threshold. Store score, grader version and evidence source.
- Expired attempts grade only answers saved before the deadline.
- Only a passed **platform** assessment creates evidence. Company results never change verified skills.

**Judge**
- `JUDGE_ENABLED=false` (already in `compose.yaml`) wires `DisabledJudgeAdapter`.
- When enabled, `Judge0Adapter` calls Judge0 CE ≥ 1.13.1 on a separate Linux host over a private network. Version 1.13.1 fixed the 2024 sandbox-escape CVEs.
- MVP language is Python 3. Limits: 2 s CPU, 5 s wall, 128 MB, 32 KB source, 16 KB output per case, 10 cases maximum, 2 concurrent jobs.
- `JudgeWorker` claims jobs with `FOR UPDATE SKIP LOCKED` and a lease, retries transient errors twice and recovers expired leases.
- Sample runs never earn evidence. Hidden case input and output are never returned.

## 5. Frontend

Each feature folder holds `pages/`, `components/`, `api.ts`, `types.ts`, with TanStack Query keys per feature and strict TypeScript.

| Route | Screen |
| --- | --- |
| `/learn` | Seven track cards with progress |
| `/learn/tracks/:id` | Modules and lessons, completion state |
| `/learn/lessons/:id` | Lesson with quick checks, embedded visualizers and a "Mark complete" button |
| `/practice` and `/practice/:id` | MCQ practice with explained feedback. Coding workspace |
| `/assessments` | Available and invited tests |
| `/assessments/attempts/:id` | Test workspace: server-synced timer, question palette, "Saved" indicator, submit confirmation |
| `/assessments/attempts/:id/result` | Score, pass/fail, evidence earned |
| `/skills` | Evidence view: verified vs self-declared, evidence dates |
| `/recruiter/assessments[/:id]` | Builder: questions, duration, pass mark, preview, publish, invite. Results table |

**Coding workspace (VS Code style)**
- `@monaco-editor/react`, lazy-loaded on this route only and bundled locally (no CDN) so the demo works offline.
- Layout: problem on the left; editor on the right; bottom panel with Tests / Output tabs.
- `vs-dark` theme follows the app's dark/light mode. Ctrl+Enter runs samples, Ctrl+Shift+Enter submits.
- When the judge is disabled, a clear banner shows "Code execution unavailable in this build". Sample expected outputs stay visible. Run and Submit are disabled with a reason, never dead buttons.

## 6. Interactive features (proposed, needs team agreement)

These run entirely in the browser. They animate fixed algorithms and never execute student code, so they stay within the AGENTS.md judge rules.

| Feature | Where | Effort |
| --- | --- | --- |
| Quick-check questions after lesson sections | Lessons (reuses practice MCQ API) | Small |
| DSA step-through visualizer: sorting, binary search, stack/queue, BFS/DFS. Student sets input, steps forward and back | DSA lessons | Medium |
| CPU scheduling simulator: FCFS, SJF, Round Robin with a Gantt chart | OS lesson | Medium |
| TCP handshake / packet path animation | Networking lesson | Small |
| SQL output prediction with a rendered table (the safe SQL fallback) | SQL practice | Small |
| Skill radar: verified vs declared | `/skills` | Small |
| "What-if" match preview: "pass SQL level 2 → match 60% → 80%", labelled as a projection | Job detail (with Mim) | Small, needs Mim |

Lessons embed visualizers with a whitelisted Markdown directive, for example `:::visualizer{type="binary-search"}`. The renderer maps known types to React components and drops anything else, so sanitisation still holds.

Streaks, XP, badges, leaderboards and spaced repetition are P1 in AGENTS.md. They wait until the P0 gates pass.

## 7. Content (original, synthetic, demo-profile only)

| Item | My share | Team total |
| --- | --- | --- |
| Tracks | Programming, DSA, SQL | 7 |
| Lessons | At least 1 per track, in Markdown with visualizer directives | 7+ |
| MCQs with explanations | 3 per track (9) | 21 |
| Coding prompts with sample and hidden cases | 5 | 5 |
| SQL exercises | 3, as labelled output-prediction theory | 3 |
| Platform assessments | One per track. Levels seeded explicitly (level 1 = beginner) | 7 |

Fixtures live in `backend/src/main/resources/demo/` and load only when `DEMO_SEED_ENABLED=true`.

## 8. Tests

- **Unit (JUnit):** MCQ and coding grade math, percent and threshold edges, expired-attempt grading, output normalisation, idempotent submit, evidence only from platform passes.
- **MockMvc / integration (real PostgreSQL):** answer save after deadline returns 409; second start returns the same attempt; second submit returns the same result; no `answer_key` or hidden cases in any student payload; another student's attempt returns 404; another org's assessment, results and invitations return 404; missing CSRF returns 403; judge disabled returns 503 and no score.
- **Vitest:** timer display from server deadline, answer palette state, visualizer step logic, scheduling simulator output.
- **Playwright:** lesson → practice → assessment pass → evidence visible. Run as part of Mim's main journey.

## 9. Timeline

| Hours | Work | Exit check |
| --- | --- | --- |
| 0–2 | Kickoff contracts (section 2). Draft V2/V3 SQL. List skills and content outline | Contracts written down. Migration numbers assigned |
| 2–8 | Entities, repositories, `GradingService` with unit tests, seed format. Write my 3 tracks' lessons and MCQs. Frontend track and lesson pages against the contract | Grading tests pass. Content files ready |
| 8–16 | Apply V2 after V1. Learning, progress and practice APIs on real auth. Lesson page with quick checks. DSA visualizer | Lesson completion persists after reload. Practice feedback works |
| 16–24 | V3. Platform assessment start/save/submit/grade/evidence. Test workspace and result page. Skill evidence view. Hand verified levels to Mim | A real pass changes the verified level and the job match |
| 24–32 | Company question authoring, publish/freeze, invitations, restricted results, recruiter builder. Monaco workspace. Judge trial on separate Linux host with Akram. **Judge decision by hour 32** | Recruiter invites, student completes, recruiter sees real grade |
| 32–40 | Edge cases: deadlines, idempotency, hidden answers, judge unavailable. OS scheduler and networking visuals if time allows. Responsive and keyboard checks | Negative tests pass. No dead buttons |
| 40–46 | Verify content counts. Rehearse learning, assessment and coding demo segments | Clean environment demo works |
| 46–48 | Freeze. Confirm grades, evidence and judge mode on the final build | Recorded in BUILD_STATUS |

**Cut order if time runs short:** networking animation, then OS simulator, then skill radar, then company coding questions (theory-only company tests stay). Never cut grading correctness, timer enforcement or hidden-answer protection.

## 10. Risks

| Risk | Mitigation |
| --- | --- |
| Judge0 won't run safely (cgroup issues, no spare Linux host) | `DisabledJudgeAdapter` from day one. Coding shown as unverified. Theory carries assessments |
| V1 is late, so V2 can't apply | Write and unit-test domain logic and the frontend against the contract first |
| `skills` table ownership unclear | Settle at hour 2 (section 2) |
| Timer drift between client and server | Client only displays `deadline_at` from the server. Server enforces on save and submit |
| Duplicate submit under retries | Idempotent submit keyed on attempt state, in one transaction |
| Monaco slows first page load | Lazy route chunk, local bundle |

## 11. Open decisions for the team

1. Approve section 6 (interactive features), or a subset.
2. `skills` table: V1 (Akram) or move `student_skills` to V2.
3. Add `questions.explanation_md`.
4. Company result visibility policy: does the student see the score only, or score plus answers?
5. Spare Linux machine or local VM for the Judge0 trial.
