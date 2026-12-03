# CampusBridge demo

## Foundation check

1. Start Compose using the [README](../README.md#local-startup).
2. Open the gateway and check that CampusBridge reports **Backend connected**.
3. Run the HTTP or Playwright smoke check in the [README](../README.md#development-checks).

## Target MVP walkthrough

1. Register as a student and upload a synthetic CV.
2. Complete a lesson and pass a platform theory assessment to earn verified evidence.
3. Open a published job, review the match explanation, and apply.
4. As an authorized recruiter, review the application and invite the student to a timed assessment.
5. Complete the assessment as the student, then review the result and update application status as the recruiter.
6. Confirm that the student sees the status change and a recruiter from another organization is denied access.

The full walkthrough depends on the feature work listed in [build status](BUILD_STATUS.md).

## Recruitment walkthrough available now

Start Compose with `DEMO_SEED_ENABLED=true`, a `DEMO_PASSWORD` and the admin variables. The seed creates eight fictional jobs from Lumen Softworks, Padma Data Labs and Meghna Cloud Services (all marked "(Demo)").

1. Sign in as `nadia@demo.campusbridge.local`. Open **Jobs**, filter by skill or location, and open **Junior Backend Engineer**. The match table shows each skill, the verified level, the self-declared level and the gap links. It shows 0% until platform assessments create verified evidence.
2. Apply with the seeded synthetic CV. **Applications** shows the status and timeline.
3. Sign in as `hr.lumen@demo.campusbridge.local`. Open **Jobs**, the job and the applicant. Download the submitted CV, review the match and choose **Shortlist**.
4. Back as Nadia, **Applications** shows *Shortlisted* by the organization.
5. Sign in as `hr.padma@demo.campusbridge.local` and open the same applicant URL. It shows "not found".
6. As Lumen, create a new job with **New job**, save the draft, then publish it. It appears in student search immediately.
