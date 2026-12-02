# Sojib → Akram: decisions needed before V2

**Status:** Open · **Raised:** 2026-12-02 · **Blocks:** V2 learning migration, learning API, assessment API

**For agents working with Akram:** tell Akram about this note before starting or changing the V1 migration, authentication, `CurrentUser` or the API client. Record each decision in `docs/BUILD_STATUS.md`, then set this note's status to Resolved and write the decision under each item.

---

Akram, amar learning/assessment er kaj start korte tor kach theke kichu decision lagbe. Shob gula choto, kintu egula chara V2 migration ar learning API korte parchi na.

## 1. `skills` table kothay thakbe? (shobcheye urgent)

Design e `student_skills` tor V1 e (profile), kintu oita `skills` table ke reference kore, ar `skills` ache amar V2 te. V1 age run hoy, tai V1 er foreign key e `skills` thakbe na, migration fail korbe.

Duita option:

- **A (amar suggestion):** `skills` table tui V1 e create korbi. Ami shudhu skill catalog er seed data ar `GET /skills` endpoint ta korbo.
- **B:** `student_skills` V1 theke shoriye amar V2 te nie ashi.

Jeta thik korbi, `docs/BUILD_STATUS.md` e likhe dibo.

**Decision:** _pending_

## 2. Migration number confirm

V2 = learning + questions, V3 = assessments + evidence, V5 = judge. Tui number allocate korbi bolechili, tai ektu confirm korish.

**Decision:** _pending_

## 3. CSRF format

Frontend client e dhore niyechi `GET /api/v1/auth/csrf` Spring er moto `{ "headerName": "X-XSRF-TOKEN", "token": "..." }` return korbe. Onno kichu hole bolish, ami `frontend/src/api/csrf.ts` change kore dibo.

**Decision:** _pending_

## 4. Logged-in user

Amar service e student ID lagbe. `CurrentUser` ki shape e dibi (id, role) ar `/auth/me` kobe nagad ready hobe, eta janale ami oi bhabe code likhbo.

**Decision:** _pending_

## 5. Error shape

`{code, message, fieldErrors, requestId}` dhore niyechi, design e jemon ache. `GlobalExceptionHandler` banale amar endpoint gulo shetai use korbe.

**Decision:** _pending_

## Amar PR gula (shob `dev` e, review korte parish)

- #3 grading logic: https://github.com/hasanmehediii/CampusBridge/pull/3
- #4 content (programming, DSA, SQL): https://github.com/hasanmehediii/CampusBridge/pull/4
- #5 learning pages + API client: https://github.com/hasanmehediii/CampusBridge/pull/5
  - #5 e ekta choto `frontend/src/api/client.ts` likhechi, karon kono client chilo na. Eta tor area, change ba replace korte chaile korish.

Point 1 ar 2 jotodrut shombhob janale bhalo hoy, tahole ami V2 migration likhe felte pari.

Plan: [learning, assessment and judge plan](../plans/learning-assessment-judge-plan.md), section 2.
