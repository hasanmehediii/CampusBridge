# CampusBridge API

Every `/api/v1` endpoint and its access rule. The [OpenAPI specification](openapi.yaml) has the request and response schemas; [ARCHITECTURE.md](ARCHITECTURE.md) has the domain rules behind them. The gateway forwards `/api` and `/api/*` to the API and forwards the exact health path. The React client calls the same origin.

## Conventions

- JSON responses use DTOs. Lists use `{items,page,size,total}`, with zero-based pages, a default page size of 20 and a maximum of 100.
- Errors use `{code,message,fieldErrors,requestId}`. `requestId` matches the `X-Request-Id` response header and the server logs.
- Status codes: 400 `VALIDATION_FAILED` or `MALFORMED_REQUEST`, 401 `UNAUTHENTICATED` or `INVALID_CREDENTIALS`, 403 `FORBIDDEN` or `CSRF_INVALID`, 404 `NOT_FOUND`, 409 conflicts such as `EMAIL_TAKEN`, `INVALID_TRANSITION` or `STALE_UPDATE`, 429 `RATE_LIMITED`.
- Authentication uses an HTTP-only session cookie. Every POST, PUT, PATCH and DELETE needs the CSRF header, including login and registration. Get it from `GET /api/v1/auth/csrf` as `{headerName: "X-CSRF-TOKEN", token}`. Login, registration and logout rotate the session and token, so fetch the token again afterwards.
- Roles come from the server session, never from a request body. Organization access is a membership check; a recruiter who is not a member of an organization gets 404 for it.
- New routes must specify authentication, ownership and organization membership requirements.

## Available

| Method | Path | Rule |
| --- | --- | --- |
| GET | `/actuator/health` | Public. `{"status":"UP"}` or 503 |
| GET | `/api/v1/auth/csrf` | Public. Session CSRF token |
| POST | `/api/v1/auth/register/student` | Public. Creates a student, an empty private profile and a session. 201 with `Me` |
| POST | `/api/v1/auth/register/recruiter` | Public. Creates a recruiter, a PENDING organization they own and a session. 201 with `Me` |
| POST | `/api/v1/auth/login` | Public. Generic 401 on a wrong email or password; 429 after 5 failures per email in 15 minutes |
| POST | `/api/v1/auth/logout` | Ends the session. 204 |
| GET | `/api/v1/auth/me` | Signed in. `{id,email,displayName,role,organizations[]}` |
| GET, PATCH | `/api/v1/students/me` | Student only, own profile. PATCH replaces every editable field |
| GET, PUT | `/api/v1/students/me/skills` | Student only. PUT replaces the declared set (levels 1–3, max 50). `verifiedLevel` comes only from platform evidence and is never set by the client |
| GET, POST | `/api/v1/students/me/cvs` | Student only. POST is multipart `file`: PDF signature, 5 MB, 5 CVs each. 413 `FILE_TOO_LARGE`, 400 `INVALID_FILE`, 409 `CV_LIMIT_REACHED` |
| DELETE | `/api/v1/students/me/cvs/{cvId}` | Owning student only. 204; 409 once an application uses it |
| GET | `/api/v1/cvs/{cvId}` | Owning student only, others 404. PDF attachment, `nosniff`, `no-store`. Recruiters use the application CV route below |
| GET, PATCH | `/api/v1/organizations/{orgId}` | Recruiter member of that organization only |
| GET | `/api/v1/admin/organizations?status=` | Admin only. Paginated, oldest first |
| PATCH | `/api/v1/admin/organizations/{orgId}/status` | Admin only. PENDING → APPROVED or REJECTED; APPROVED → SUSPENDED; SUSPENDED or REJECTED → APPROVED. Audited |
| GET | `/api/v1/jobs?q=&skill=&type=&mode=&level=&location=&organizationId=&minMatch=&sort=&page=&size=` | Signed in. Published jobs of approved organizations before the deadline. `skill` repeats and every listed slug must be on the job. `minMatch` and `sort=MATCH` are students only (400 `MATCH_STUDENTS_ONLY` otherwise). `sort` is `RECENT` (default), `DEADLINE` or `MATCH`. Students also get `match` and their `applicationId`/`applicationStatus` |
| GET | `/api/v1/jobs/{jobId}` | Signed in. Hidden jobs (draft, closed, expired, unapproved organization) are 404 |
| GET | `/api/v1/jobs/{jobId}/match` | Student only. Explained match from verified levels: required weight 2, preferred 1, `min(verified/required,1)`, rounded half up. No skills → `available:false`, `score:null` |
| POST | `/api/v1/jobs/{jobId}/applications` | Student only, `{cvId}` of an own CV. 201. Any match score may apply. 409 `ALREADY_APPLIED` (unique job/student, also when withdrawn), 409 `JOB_NOT_OPEN` (closed or past deadline), 404 for hidden jobs or someone else's CV. Snapshots the CV reference and job requirements |
| GET | `/api/v1/students/me/applications` | Student only. Newest first, with the status timeline. Event `actor` is `APPLICANT` or `ORGANIZATION`; recruiters are not named |
| POST | `/api/v1/applications/{applicationId}/withdraw` | Owning student only, others 404. From any nonterminal status; repeating it returns the withdrawn application; 409 from OFFERED or REJECTED |
| GET, POST | `/api/v1/organizations/{orgId}/jobs` | Member of that APPROVED organization (403 `ORGANIZATION_NOT_APPROVED` otherwise). GET pages own jobs with `applicationCount`, `?status=`. POST creates a DRAFT; 400 `DEADLINE_IN_PAST`, `INVALID_SALARY_RANGE`, `UNKNOWN_SKILL`, `DUPLICATE_SKILL`; at most 15 skills, levels 1–3 |
| GET, PATCH | `/api/v1/organizations/{orgId}/jobs/{jobId}` | Same rule; another organization's job is 404. PATCH replaces every field; 409 `JOB_CLOSED` |
| POST | `/api/v1/organizations/{orgId}/jobs/{jobId}/publish` | DRAFT → PUBLISHED; repeat is a no-op. 409 `DEADLINE_PASSED`, 409 `INVALID_TRANSITION` from CLOSED. Audited |
| POST | `/api/v1/organizations/{orgId}/jobs/{jobId}/close` | Stops new applications; existing ones keep their status. Repeat is a no-op. Audited |
| GET | `/api/v1/organizations/{orgId}/jobs/{jobId}/applications?status=` | Same rule. Applicants oldest first with match score against their requirement snapshot |
| GET | `/api/v1/organizations/{orgId}/applications/{applicationId}` | Same rule; applications to other organizations' jobs are 404. Applicant profile without CGPA, match breakdown, snapshot, timeline and `allowedStatuses` |
| PATCH | `/api/v1/organizations/{orgId}/applications/{applicationId}/status` | Same rule, `{status}` of SHORTLISTED, OFFERED or REJECTED (400 `INVALID_STATUS` otherwise). APPLIED/INVITED/ASSESSED → SHORTLISTED; SHORTLISTED → OFFERED; nonterminal → REJECTED. Others 409 `INVALID_TRANSITION`. Same status is a no-op. Recorded and audited |
| GET | `/api/v1/organizations/{orgId}/applications/{applicationId}/cv` | Same rule. The CV submitted with that application, as a PDF attachment |

Application statuses INVITED and ASSESSED are set only by the assessment module through `ApplicationService.recordInvitation` and `recordAssessed` (both need the caller's transaction and are safe to retry). `requireForInvitation` checks that a recruiter may invite an application's student.

The first admin comes from `CAMPUSBRIDGE_ADMIN_EMAIL` and `CAMPUSBRIDGE_ADMIN_PASSWORD` at startup. There is no admin registration route.

## Learning

Content comes from `backend/src/main/resources/demo/learning/*.yml` and loads with `DEMO_SEED_ENABLED=true`. The skill catalog is seeded on every start.

| Method | Path | Rule |
| --- | --- | --- |
| GET | `/api/v1/skills` | Any signed-in role. The skill catalog `[{id,slug,name,category}]`, one skill per track, not paginated |
| GET | `/api/v1/tracks?page=&size=` | Any signed-in role. Published tracks in catalog order with the student's lesson counts (0 for other roles). Paginated |
| GET | `/api/v1/tracks/{trackId}` | Any signed-in role. Ordered modules and published lessons with completion. Unpublished → 404 |
| GET | `/api/v1/lessons/{lessonId}` | Any signed-in role. Markdown body, completion, previous and next lesson. Unpublished → 404 |
| PUT | `/api/v1/lessons/{lessonId}/progress` | Student only (403 otherwise), own progress, CSRF required, idempotent. Never creates verified evidence |

## Practice

Platform practice questions only. Assessment and company questions return 404. Practice is stateless: nothing is stored and no verified evidence is created.

| Method | Path | Rule |
| --- | --- | --- |
| GET | `/api/v1/practice/questions?skill=&page=&size=` | Student only. No answer keys, explanations or hidden cases. Paginated |
| GET | `/api/v1/practice/questions/{questionId}` | Student only. MCQ options, or coding sample cases with `judgeAvailable: false` |
| POST | `/api/v1/practice/questions/{questionId}/answer` | Student only, CSRF required. MCQ only. Returns correctness, the correct option and the explanation |

## Assessments

Platform tests (V3). Student only; anyone else's attempt is 404. Rules are in [ARCHITECTURE.md](ARCHITECTURE.md) §6. No response carries answer keys, explanations or which questions were right.

| Method | Path | Rule |
| --- | --- | --- |
| GET | `/api/v1/assessments` | Published platform tests in track order, each with the student's `standing` (state, open attempt, best score, `retakeAvailableAt`) |
| GET | `/api/v1/assessments/{assessmentId}` | One platform test with its standing |
| POST | `/api/v1/assessments/{assessmentId}/attempts` | CSRF. Starts a timed attempt or returns the open one, with `serverNow`. 409 `ALREADY_PASSED`, 409 `RETAKE_COOLDOWN`, 503 `JUDGE_DISABLED` for coding tests |
| GET | `/api/v1/attempts/{attemptId}` | Own attempt with questions and saved choices. Past the deadline it is graded and returned without questions |
| PUT | `/api/v1/attempts/{attemptId}/answers/{questionId}` | CSRF. `{optionKey}`. 409 `ATTEMPT_EXPIRED` from the deadline, 409 `ATTEMPT_CLOSED` after submit, 400 `UNKNOWN_OPTION` |
| POST | `/api/v1/attempts/{attemptId}/submit` | CSRF, idempotent. Grades; a platform pass writes evidence and raises the verified level |
| GET | `/api/v1/attempts/{attemptId}/result` | Score, outcome, evidence and `retakeAvailableAt`. 409 `ATTEMPT_IN_PROGRESS` before the end |
| GET | `/api/v1/students/me/evidence` | The student's evidence from passed platform tests, newest first |

## Planned

These routes are agreed but not built. Add their OpenAPI schemas as each one lands. Rules are in [ARCHITECTURE.md](ARCHITECTURE.md) §6 and §8.

| Method | Path | Rule |
| --- | --- | --- |
| GET | `/api/v1/assessments` (company tests) | Student. Company tests the student is invited to, next to the platform tests |
| POST, GET | `/api/v1/submissions`, `/api/v1/submissions/{id}` | Own attempts. 202 and poll. 503 `JUDGE_DISABLED` while the judge is off |
| POST | `/api/v1/organizations/{orgId}/questions` | Approved member. Company question authoring |
| GET, POST | `/api/v1/organizations/{orgId}/assessments` | Approved member. Company tests |
| PUT | `/api/v1/organizations/{orgId}/assessments/{testId}/questions` | Approved member. Draft tests only |
| POST | `/api/v1/organizations/{orgId}/assessments/{testId}/publish` | Approved member. Freezes question versions |
| POST | `/api/v1/organizations/{orgId}/assessments/{testId}/invitations` | Approved member. `{applicationIds, expiresAt}`; moves applications to INVITED |
| GET | `/api/v1/organizations/{orgId}/assessments/{testId}/results` | Approved member. Results for that organization only |
