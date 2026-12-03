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
| GET | `/api/v1/cvs/{cvId}` | Owning student only for now, others 404. PDF attachment, `nosniff`, `no-store` |
| GET, PATCH | `/api/v1/organizations/{orgId}` | Recruiter member of that organization only |
| GET | `/api/v1/admin/organizations?status=` | Admin only. Paginated, oldest first |
| PATCH | `/api/v1/admin/organizations/{orgId}/status` | Admin only. PENDING → APPROVED or REJECTED; APPROVED → SUSPENDED; SUSPENDED or REJECTED → APPROVED. Audited |

The first admin comes from `CAMPUSBRIDGE_ADMIN_EMAIL` and `CAMPUSBRIDGE_ADMIN_PASSWORD` at startup. There is no admin registration route.

## Learning

Content comes from `backend/src/main/resources/demo/learning/*.yml` and loads with `DEMO_SEED_ENABLED=true`. The skill catalog is seeded on every start.

| Method | Path | Rule |
| --- | --- | --- |
| GET | `/api/v1/skills` | Any signed-in role. The skill catalog, one skill per track |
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

## Planned product API

Section 10 of the [system design](../SYSTEM_DESIGN.md#10-rest-api-contract) lists the other planned `/api/v1` resource paths. Add their schemas to OpenAPI as each feature lands.
