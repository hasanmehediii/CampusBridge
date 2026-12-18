# CampusBridge demo

## Setup

1. Run `python run.py --demo` (see the [README](../README.md#run-it)). Open <http://127.0.0.1:8080> and check that the landing page shows **Backend connected**.
2. The demo accounts and their shared password are in the [README](../README.md#demo-accounts) and `.env`.
3. Optional: run `bash scripts/smoke-test.sh` and the Playwright suite first (see [development checks](../README.md#development-checks)).

Everything shown is synthetic and marked "(Demo)". Simulations, such as the labs and SQL theory, say so on screen. Never present a fixture or a seeded result as a live one.

## Hackathon walkthrough without a judge host

Use a fresh synthetic student account for the timed test so you can earn the skill during the demo. Rehearse with a separate synthetic account.

1. Open **Practice → Programming Fundamentals → Sum of even numbers**. Show the language picker and switch between Python 3, Java and JavaScript. Each language has a separate draft.
2. Click **Go to test cases** and expand **Seeded demo output for case 1** to show the stored example. Expand **Compare output for case 1 manually**. Enter `5` and click **Compare output** to show **Output differs**. Replace it with `6` and compare again to show **Output matches**.
3. Open **Junior Backend Engineer** from **Jobs** and show the SQL skill gap. Then go to **Skills → SQL and Databases, Level 1**, start the timed test, answer and submit. Show **Passed** and the verified SQL skill on the result page.
4. Open the same job again. With no prior verified skills, the verified SQL level moves the match from **0% to 20%**.

If you want to show a synthetic code example executing online as a separate step, run it in [Judge0 IDE](https://ide.judge0.com/) and bring its output back to CampusBridge for comparison.

For the pitch, say “Coding practice shows a stored reference output and compares pasted text. The timed SQL assessment is graded by the backend and updates the job match live.” In-app Python, Java and JavaScript execution requires a separate private Judge0 host. [Judge setup](ARCHITECTURE.md#enable-a-private-practice-judge)

## What works today

**Learning and practice** (as `nadia@demo.campusbridge.local`):
1. **Learn** shows seven tracks with progress. Open **Data Structures and Algorithms**, then **Complexity and binary search**.
2. Step through the binary-search lab, answer the "Check your understanding" questions, and choose **Mark as complete**. Progress survives a reload.
3. Try the other labs:
   - BFS grid (**Stacks, queues and breadth-first search**)
   - CPU scheduling (**Operating Systems**)
   - subnet calculator and TCP handshake (**Computer Networking**)
   - SQL playground (**SQL and Databases**)
4. **Practice**: filter by a skill, open a question, press `1`–`4` and Enter, read the explanation, and go to **Next question**. When live execution is unavailable, coding questions support manual comparison for samples and custom cases with expected output.
5. **Skills**: open **SQL and Databases, Level 1**, read "Before you start" and choose **Start now**.
   - The countdown comes from the server. Press `1`–`4` to answer; each answer shows **Saved**. Reload the page: the answers and the timer stay.
   - Submit. A pass shows the score ring and "SQL and Databases is now verified at level 1". The answer keys are in `backend/src/main/resources/demo/learning/sql.yml`; rehearse with them.
   - Back on **Skills**, the card shows **Verified L1**, and the evidence history lists the pass. A failed test shows the retake time instead (24 hours; set `ASSESSMENT_RETAKE_COOLDOWN=5m` in `.env` for rehearsals).
6. Switch to **বাংলা** and to dark mode at any point.

**Recruitment:**
1. As Nadia, open **Jobs**, filter by skill or location, and open **Junior Backend Engineer**.
   - The match table shows the verified level, the declared level and gap links for each skill.
   - After the SQL pass above, the SQL row counts verified level 1 and the match goes up. Without a pass it stays 0%.
2. Apply with the seeded CV. **Applications** shows the status and timeline.
3. As `hr.lumen@demo.campusbridge.local`, open **Jobs**, then the job, then the applicant. Download the submitted CV, review the match and choose **Shortlist**.
4. As Lumen, publish a multiple-choice company test from **Tests**. Return to Nadia's applicant page, choose it under **Company tests**, set a start deadline, and select **Invite to test**.
5. As Nadia, open **Applications** and take the test from the invitation on the job's card. After submitting, confirm the application shows *Assessed* and the invitation shows the score. As Lumen, open the test's results from the applicant page.
6. As `hr.padma@demo.campusbridge.local`, open the same applicant URL. The app shows a not-found message.
7. As Lumen, create a job with **New job**, save the draft and publish it. It appears in student search at once.

**Admin:** sign in as the admin from `.env`, open **Organizations**, and approve the organization of `hr.pending`.

## Target MVP walkthrough

1. A student signs up, fills in the profile and uploads a synthetic CV.
2. The student completes a lesson and passes a platform theory test. The verified skill appears, and the job match goes up.
3. The student filters jobs and applies.
4. The recruiter reviews the applicant for the published job, invites them to a timed theory test and reviews the server-graded result.
5. The student sees the status change. A second organization is denied.
6. After a restart, everything is still there.

## Five-minute pitch

| Time | Beat |
| --- | --- |
| 0:00–0:40 | The university-to-job gap; why CGPA is a poor proxy; a two-sided product |
| 0:40–1:35 | Student: profile and CV, a lesson with a lab, practice |
| 1:35–2:25 | A platform test earns verified evidence, and the job match updates with the gap explained |
| 2:25–3:05 | Filter jobs and apply |
| 3:05–4:10 | Recruiter: publish, review the applicant, invite to a test, review the result |
| 4:10–4:40 | The student sees the status; another organization is denied; the judge is disabled by design and labelled |
| 4:40–5:00 | Architecture, free local stack, what comes next |

Keep a recorded run, screenshots and a `pg_dump` of the rehearsed data as a fallback. If any step uses a preseeded result, say so.
