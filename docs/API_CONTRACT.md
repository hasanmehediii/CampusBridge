# CampusBridge API contract

The [OpenAPI specification](openapi.yaml) has the request and response schemas. The gateway forwards `/api` and `/api/*` to the API and forwards the exact health path. The React client calls the same origin.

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
| GET | `/api/v1/skills` | Signed in. The skill catalog `[{id,slug,name,category}]`, not paginated |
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

## Planned product API

### Contracts defined ahead of implementation

These schemas are in [OpenAPI](openapi.yaml) with `x-implementation-status: planned`, so the frontend and backend build against the same shapes. The routes are not served yet.

| Method | Path | Rule |
| --- | --- | --- |
| GET | `/api/v1/tracks` | Signed-in session. Published tracks with the current student's lesson counts. Paginated |
| GET | `/api/v1/tracks/{trackId}` | Signed-in session. Ordered modules and lessons with completion |
| GET | `/api/v1/lessons/{lessonId}` | Signed-in session. Markdown body, completion, previous and next lesson |
| PUT | `/api/v1/lessons/{lessonId}/progress` | Student only, own progress, CSRF required, idempotent. Never creates verified evidence |

Section 10 of the [system design](../SYSTEM_DESIGN.md#10-rest-api-contract) lists the other planned `/api/v1` resource paths. Add their schemas to OpenAPI as each feature lands.
