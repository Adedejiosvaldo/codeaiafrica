# Deploy Akada Labs on Vercel

Import the repository with its root directory set to the repository root. The root `vercel.json` routes the site and learner pages to Vite and `/api` to FastAPI on the same domain. The document chunker is private. Vercel injects `CHUNKER_SERVICE_URL` into FastAPI, so leave that variable unset in project settings.

## Set up the database

Give Preview and Production separate persistent PostgreSQL databases. Set `DATABASE_URL` and a stable `SECRET_KEY` in each environment and keep Vercel's system environment variables available. Set `PUBLIC_URL` to the canonical site origin in Production so generated learner links keep working across deployments. Preview defaults to the deployment URL. Provider and email settings use the same names as in [the environment example](../.env.example).

Run migrations once per database before its first deployment and again before releases that introduce migrations. Run the command from `backend/` with the target `DATABASE_URL` and `SECRET_KEY` exported. For the initial team account, also export `ADMIN_EMAIL` and `ADMIN_PASSWORD` for this command.

```sh
python -m pip install -r requirements.txt
python -m app.cli migrate
```

Hosted functions use the initialized database without running migrations or seeding accounts on startup. If you're moving an existing SQLite deployment, transfer its data separately before switching traffic. Running migrations creates the schema in the target database.

## Check the routes locally

With Docker running, run these commands from the repository root. The scratch database keeps the smoke test separate from your usual local database.

```sh
akada_dev_dir=$(mktemp -d)
DATABASE_URL="sqlite:///$akada_dev_dir/akada.db" \
  PUBLIC_URL=http://localhost:3000 npx vercel@latest dev --local
```

Open `http://localhost:3000/try` directly to check the React Router fallback. Request `/api/health` on the same origin and look for both `"database":"ok"` and `"chunker":"ok"`. The health check exercises the private binding. Browser labs are served under `/learn/:token/lab/:week`, and their Python assets under `/pyodide/`.

## Send the daily emails

Reminders, the Friday summary and the 3-month survey go out when something calls `/api/cron/daily` once a day.

1. Set `CRON_SECRET` to a long random string in the Vercel project's Production environment.
2. In GitHub, open the repository's Settings, Secrets and variables, Actions, and add `CRON_SECRET` (the same value) and `SITE_URL` (your site's address).
3. The "Daily emails" workflow then calls it every morning. Run it once by hand from the Actions tab to check.

GitHub only runs schedules from the default branch, and pauses them if a public repository has no activity for 60 days.

## Know the limit

Request limits (for example, sign-in attempts) are counted separately in each running copy of the API, so on Vercel they are looser than on one server. The daily AI limits and budget are counted in the database, so they are exact.
