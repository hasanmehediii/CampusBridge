# CampusBridge security

The local Compose gateway binds to loopback. PostgreSQL is reachable only on the internal data network. The API has no published port. CV files are stored in a separate private volume that the gateway never serves.

## Sessions and access

- Spring Security denies unknown routes. Sign-in creates a server-side HTTP session with an HTTP-only, SameSite=Lax cookie; set `SESSION_COOKIE_SECURE=true` behind HTTPS. Sign-in rotates the session ID and the CSRF token. Sessions expire after `SESSION_TIMEOUT` (8 hours by default).
- Every mutation needs the session CSRF token, including login and registration. No token is stored in `localStorage`.
- Passwords are hashed with BCrypt (`BCRYPT_STRENGTH`, default 12) and must have 10 to 72 characters. Sign-in errors are generic. Five failed sign-ins for one email within 15 minutes are blocked for that window; the counter is in memory and resets on restart.
- Roles are fixed by the registration route. `/api/v1/admin/**` requires ADMIN, `/api/v1/students/me/**` requires STUDENT and `/api/v1/organizations/**` requires RECRUITER. Services then check organization membership; a non-member gets 404. Organization work such as jobs and tests must use `OrganizationService.requireApprovedMember`.
- The first admin is created from environment variables only. `scripts/run.ps1` generates a random admin password in `.env` on first run. There is no default password.
- Organization registration and status changes are written to `audit_events`. A disabled account cannot sign in, but an already open session for it lasts until it expires.

## CV files

- PDF only, checked by the `%PDF-` file signature rather than the declared type. At most 5 MB and 5 CVs per student.
- Stored under a random server-generated name (`<uuid>.pdf`). The original name is kept only as metadata after removing path parts and control characters. Storage keys are validated, so a path cannot leave the CV directory.
- Downloads go through the API only: the owning student for now; recruiters will get only CVs submitted to their organization's jobs through `CvService.openForApplication`. Admins have no CV access. Responses are attachments with `nosniff` and `Cache-Control: no-store`.
- Uploads and deletions are audited without the file name. There is no malware scan; use synthetic CVs only and add scanning before any public deployment.

## Code execution

Run future coding submissions only through a verified isolated judge. The current build has no execution endpoint. See the [judge guide](../infra/judge/README.md).
