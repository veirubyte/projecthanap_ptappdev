# Project HANAP Operations and Turnover Guide

- **System:** Project HANAP (`https://projecthanap-campus-system.vercel.app`)
- **Repository:** `https://github.com/veirubyte/projecthanap_ptappdev`
- **Security Rule:** This document contains **zero passwords, tokens, API keys, or connection strings**. Store credentials only in the hosting provider's secret manager or the team's approved password vault.

## 1. Accounts

Record who currently controls each external service before transferring ownership to the next maintainer or campus office. Unknown emails or billing details are marked honestly as pending confirmation rather than guessed.

| Service | Purpose | Account Owner / Role | Contact / Access Note |
|---|---|---|---|
| **GitHub** (`veirubyte/projecthanap_ptappdev`) | Source code, pull requests, issues, and Vercel auto-deploy trigger | Repository owner (`veirubyte`) and GitHub Manager (Jake Roi Eloreta) | Transfer or grant Maintainer/Admin access in GitHub Settings; verify email in owner dashboard. |
| **Vercel** (`projecthanap-campus-system`) | Production web hosting, serverless runtime logs, environment variables, rollbacks | Team Vercel project owner (confirm exact account email during live handover) | Add incoming maintainer as team member before removing departing owners. |
| **Supabase** (`ap-southeast-1`, Singapore) | Managed PostgreSQL database, RLS policies, SQL Editor, backups | Team Supabase project owner (confirm exact account email and free-tier status during live handover) | Rotate database password after ownership transfer and update `DATABASE_URL` in Vercel. |
| **Google Cloud Console** (optional) | OAuth 2.0 Web Client for `Continue with Google` sign-in | Confirm owner during handover if OAuth is enabled in production | Verify authorized redirect URI matches `https://projecthanap-campus-system.vercel.app/auth/google/callback`. |
| **Google AI Studio / Groq** (optional) | `GEMINI_API_KEY` and optional `GROQ_API_KEY` for HANAP AI Assistant | Confirm owner during handover | Assistant degrades gracefully to built-in local guide if keys expire or are revoked. |
| **SMTP Email Provider** (optional) | Outbound delivery of 6-digit MFA codes and password reset emails | Confirm owner during handover | Without SMTP credentials, codes log to server output (intended for local dev only). |

## 2. Secrets

All secrets live in **Vercel -> Project Settings -> Environment Variables** (production) or a local gitignored **`.env`** file (never committed). See [`.env.example`](../../.env.example) for the complete blank template.

| Variable Name | Where Stored | Required in Prod? | Rotation Note |
|---|---|---|---|
| `SESSION_SECRET` | Vercel Env Vars / local `.env` | Yes (app throws if unset when `NODE_ENV=production`) | Generate a 32+ byte random hex string. Rotating invalidates existing cookies and device-trust signatures. |
| `DATABASE_URL` (or `SUPABASE_DB_URL`) | Vercel Env Vars / local `.env` | Yes (for Supabase) | Rotate password in Supabase Dashboard -> Project Settings -> Database, then update Vercel and redeploy. |
| `DB_SSL` | Vercel Env Vars / local `.env` | Yes (`true` for Supabase) | Keep `true` for TLS-enforced cloud PostgreSQL connections. |
| `NODE_ENV` | Vercel Env Vars / local `.env` | Yes (`production`) | Enables secure cookies, HSTS assumptions, and strict `SESSION_SECRET` checks. |
| `GEMINI_API_KEY` / `GROQ_API_KEY` | Vercel Env Vars / local `.env` | Optional | Regenerate in Google AI Studio / Groq Console if leaked or rotated. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (or `SMTP_PASSWORD`), `SMTP_FROM` | Vercel Env Vars / local `.env` | Optional (required for live MFA/reset emails) | Rotate SMTP app password in your mail provider and redeploy Vercel. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Vercel Env Vars / local `.env` | Optional | Rotate client secret in Google Cloud Console if compromised. |

Local workstation MySQL variables (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) are used only when running against local MySQL/MariaDB instead of `DATABASE_URL`.

## 3. When it fails

**"Site is down, what do I check first?"** Follow this exact triage order:

1. **Check Vercel platform status and deployments:** Open the Vercel Status page and the project's **Deployments** tab to confirm the platform is operational and the latest production build did not fail. If a recent deploy broke the site, execute the rollback procedure in [`deployment-record.md`](deployment-record.md#3-vercel-rollback-steps).
2. **Read Vercel runtime logs:** Open **Vercel Dashboard -> Logs** (or run `vercel logs https://projecthanap-campus-system.vercel.app`) to inspect HTTP 500 stack traces, missing environment variables (e.g., `SESSION_SECRET`), or database connection timeouts.
3. **Probe `/health`:** Run `curl -i https://projecthanap-campus-system.vercel.app/health`. Expected healthy response is `HTTP/1.1 200 OK` with body `{"status":"ok"}`. If `/health` fails or times out, check whether the database or serverless function threw on startup.
4. **Verify Supabase PostgreSQL connection:** Open the **Supabase Dashboard** for the project and confirm the database is **Active** (free-tier projects pause after prolonged inactivity and must be restored). Test a simple `SELECT 1;` in **SQL Editor**, verify `public.user_sessions` exists, and confirm `DATABASE_URL` in Vercel matches the active Transaction Pooler URI (`port 6543`, `DB_SSL=true`).

## 4. Backups

- **Database backup method:** Export PostgreSQL dumps or configure scheduled backups from the Supabase Dashboard (note: automated daily backups and point-in-time recovery depend on the active Supabase plan; free-tier projects should take manual `pg_dump` or SQL exports before schema changes). For local MySQL/MariaDB development, export with `mysqldump`.
- **Schema recovery files in git:** [`db/schema.sql`](../../db/schema.sql), [`supabase_schema.sql`](../../supabase_schema.sql), and [`migrations/add_custody_receipt_columns.sql`](../../migrations/add_custody_receipt_columns.sql).
- **Restore verification status:** **Pending live verification.** No dated production backup-restore drill is recorded in this repository yet. Before production launch with real student data, run a restore test into a separate empty database, record the date and operator here, and confirm row counts for `users`, `item_reports`, `claims`, and `audit_logs`.
- **Uploaded images:** Production photos are stored in `item_report_images.file_data` (Base64) inside PostgreSQL, so database backups automatically preserve uploaded images.

## 5. Known issues

See the full list of system limitations and historical Lab 1.1/1.2 triage notes in [`../../README.md#15-known-limitations`](../../README.md#15-known-limitations).

Additional Lab 1.3 operational observations:
- **Live catalog thumbnail display (`smoke-02-catalog.png`):** Two live catalog cards (`red bag` and `ID Card`) show blank grey thumbnail areas instead of the cube fallback icon, and two `School ID` entries share identical sample content. Logged in [`smoke-test.md`](smoke-test.md).
- **Dev-only moderate `npm audit` items:** `npm audit --audit-level=high` exits `0` (`0 high, 0 critical`); 2 moderate advisories remain inside `devDependencies` (`nodemon` -> `minimatch`). Production runtime (`npm audit --omit=dev`) reports `0 vulnerabilities`. See [`audit.txt`](audit.txt).
- **MySQL/PostgreSQL schema parity:** `report_matches` exists in `db/schema.sql` (MySQL/MariaDB) but is not declared in `supabase_schema.sql`. See [`../schema.md`](../schema.md#postgresql-parity-notes).

## 6. Next steps

1. **Complete a peer clean-clone test and backup-restore drill:** Have an independent group run [`clean-clone-test.md`](clean-clone-test.md) and sign the blank sign-off block, and execute a dated Supabase export/restore test into a disposable database.
2. **Investigate blank catalog thumbnails and reconcile sample data:** Inspect why `red bag` and `ID Card` render blank grey boxes on live `/catalog` (`smoke-02-catalog.png`), ensure missing images fall back to the placeholder icon consistently, and remove duplicate sample `School ID` records from production.
3. **Verify production SMTP, schema parity, and ownership transfer:** Confirm SMTP credentials are active for live MFA/password-reset email delivery, align `report_matches` parity between `db/schema.sql` and `supabase_schema.sql`, and confirm Vercel/Supabase/GitHub owner email accounts during final turnover.
