# CampusBridge API contract

## Available

| Method | Path | Response |
| --- | --- | --- |
| GET | `/actuator/health` | `200` and `{"status":"UP"}` when the API and its configured dependencies are healthy. `503` when a required dependency is down. |

The gateway forwards `/api` and `/api/*` to the API and forwards the exact health path. The React client calls the same origin.
The [OpenAPI specification](openapi.yaml) describes the current HTTP surface.

## Planned product API

### Contracts defined ahead of implementation

These schemas are in [OpenAPI](openapi.yaml) with `x-implementation-status: planned`, so the frontend and backend build against the same shapes. The routes are not served yet.

| Method | Path | Rule |
| --- | --- | --- |
| GET | `/api/v1/tracks` | Signed-in session. Published tracks with the current student's lesson counts. Paginated |
| GET | `/api/v1/tracks/{trackId}` | Signed-in session. Ordered modules and lessons with completion |
| GET | `/api/v1/lessons/{lessonId}` | Signed-in session. Markdown body, completion, previous and next lesson |
| PUT | `/api/v1/lessons/{lessonId}/progress` | Student only, own progress, CSRF required, idempotent. Never creates verified evidence |

Section 10 of the [system design](../SYSTEM_DESIGN.md#10-rest-api-contract) lists the planned `/api/v1` resource paths. Add the request and response schemas to OpenAPI as each feature lands.

- JSON responses use DTOs. Lists use `{items,page,size,total}`, with a default page size of 20 and a maximum of 100.
- Request errors use `{code,message,fieldErrors,requestId}`.
- Authentication uses an HTTP session cookie, with CSRF protection on mutations.
- New routes must specify authentication, ownership, and organization membership requirements.
