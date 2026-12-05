# Deploy the CampusBridge demo

Use Vercel Hobby for the Vite frontend and a Render Free web service for the Spring Boot Docker image. The backend uses the existing Neon Postgres database and stores private PDFs in MongoDB Atlas. Vercel proxies API requests to Render so the browser uses the Vercel origin for the HTTPS session cookie and CSRF. Hobby is intended for personal, non-commercial projects. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Render Free](https://render.com/docs/free)

## 1. Deploy the frontend first

1. Commit the deployment changes and push the branch you want to deploy to the Git repository. Keep `.env` and `.env.cloud-seed.local` private.
2. In Vercel, choose **Add New → Project**, import the repository into your **Hobby** account, and set the **Root Directory** to `frontend`. Choose **Vite** and **Node.js 22.x**. Use `npm ci`, `npm run build`, and `dist` if the dashboard asks for the install command, build command, or output directory. The repository config supplies those defaults.
3. If your changes are on `dev`, deploy that branch or promote its deployment after the build. Verify that the selected production deployment includes these changes.
4. Leave `CAMPUSBRIDGE_API_URL` empty and deploy. Open the Vercel URL and refresh `/login` to check deep links. Sign-in, jobs, and CVs become available after connecting Vercel to Render. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) · [Programmatic configuration](https://vercel.com/docs/project-configuration/vercel-ts)

## 2. Deploy the backend on Render

1. In Render, choose **New → Blueprint**, select the same repository and branch, and use the root `render.yaml`. Review the plan before applying. The Blueprint defines one **Free** Docker web service in Singapore near the Neon database. The Docker build context is `backend`, and Render checks `/actuator/health/readiness`. [Render Blueprints](https://render.com/docs/infrastructure-as-code)
2. Set `POSTGRES_URL` and `MONGODB_URL` when prompted. Copy the values from the repository's private `.env`. The app uses TLS with certificate and hostname verification. Flyway converts a pooled Neon hostname to its direct counterpart for migrations. If you have a separate direct URL, set `POSTGRES_DIRECT_URL` in the Render environment.
3. In Render, open **Connect → Outbound** on the service. In Atlas, open **Network Access → IP Access List** and add the Render CIDR ranges. The MongoDB database user needs `readWrite` on `campusbridge_cvs`, the default value of `CV_MONGODB_DATABASE`. Keep the Atlas database name the same for the seed and the deployed backend. [Render outbound ranges](https://render.com/docs/outbound-ip-addresses) · [Atlas connection guide](https://render.com/docs/connect-to-mongodb-atlas)
4. Open `https://<your-service>.onrender.com/actuator/health/readiness`. Wait for `{"status":"UP"}`. If readiness stays down, check Render logs and the Atlas IP access list. Render Free can take around a minute to wake after 15 idle minutes. [Render Free](https://render.com/docs/free)

## 3. Connect Vercel to Render

1. In the Vercel project's **Settings → Environment Variables**, add `CAMPUSBRIDGE_API_URL` to **Production**. Set it to `https://<your-service>.onrender.com`, with the actual Render hostname and with the path empty.
2. Redeploy production. Open `https://<your-project>.vercel.app/actuator/health` and `https://<your-project>.vercel.app/api/v1/auth/csrf`. Both should respond with JSON. All credentials belong in the backend environment or your private seed file. Vercel only needs the public Render origin. [External rewrites](https://vercel.com/docs/routing/rewrites) · [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
3. On the Vercel site, sign in as `nadia@demo.campusbridge.local` using `DEMO_PASSWORD` in `.env.cloud-seed.local` if you ran the full seed. Open a lesson, view the fictional vacancies, and download the synthetic CV from **Profile**. Use a synthetic PDF to check an upload and download. After a Render restart, sign in again to check persistence. Render restarts clear the in-memory session.

## Run the seed privately if needed

Run these commands from the repository root in PowerShell. The seed uses the two hosted URLs in `.env`, applies Flyway migrations, and imports the same bundled content as local Compose.

```powershell
Push-Location backend
.\mvnw.cmd -DskipTests package
Pop-Location
.\scripts\seed-cloud.ps1
```

The full seed creates fictional students and recruiters, demo organizations and jobs, and three synthetic PDFs. It generates a private admin and demo password in `.env.cloud-seed.local` on first run. Keep that file for sign-in and reuse it on retries. The seed runs on loopback and exits after startup checks and imports. If the seed workstation cannot reach Atlas, allow its external IP temporarily in Atlas before running the full seed. `-ContentOnly` imports the curriculum and platform tests while leaving account and job seeding disabled. Render loads bundled learning content on startup without running the demo-account seed.

Postgres owns users, CV metadata, permissions, and application snapshots. Atlas stores PDF bytes under server-generated keys. Maintain backups of both stores together. The Compose backup scripts target the local database and volume. Use synthetic CVs for the hosted demo. Live code execution remains disabled.
