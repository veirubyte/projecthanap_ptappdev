# Deployment Record

- **System:** Project HANAP (Holistic Asset Notification & Access Portal)
- **Repository:** `https://github.com/veirubyte/projecthanap_ptappdev`
- **Live URL:** `https://projecthanap-campus-system.vercel.app`

## 1. Host Check Table (Lab 3 p. 3)

Hosting uses **Vercel** for the Express 5 serverless runtime (`api/index.js`, `vercel.json`) and **Supabase PostgreSQL** (`ap-southeast-1`, Singapore) for the managed database.

| Check | Status | Details |
|---|---|---|
| Free tier available | Yes | Vercel Hobby (free) tier and Supabase Free tier are used for this project. |
| Managed database included / paired | Yes | Paired with Supabase Managed PostgreSQL (`DATABASE_URL` via Transaction Pooler port `6543`, SSL enabled). |
| Credit card required | No (Hobby / Free) | Neither Vercel Hobby nor Supabase Free requires a credit card for basic deployment. Billing expiration/upgrade dates are **unconfirmed** in repository records; verify in the account dashboards during handover. |
| Cold start / idle sleep behavior | Yes (expected on free tier) | Vercel serverless functions experience cold starts after idle periods; Supabase Free projects may pause after prolonged inactivity (typically 7 days with no traffic) until restored in the Supabase Dashboard. |
| Readable deployment and runtime logs | Yes | Available via Vercel Dashboard (**Deployments -> Logs / Functions**) and Vercel CLI (`vercel logs <deployment-url>`). |
| Automatic HTTPS | Yes | Vercel provisions and renews TLS certificates automatically with HSTS (`Strict-Transport-Security: max-age=31536000; includeSubDomains`) confirmed on live `curl` checks. |

## 2. Deployment Record Block (Lab 3 p. 5)

| Field | Value |
|---|---|
| **App URL** | `https://projecthanap-campus-system.vercel.app` |
| **Host** | Vercel (Serverless Express 5 via `api/index.js`, `vercel.json`) + Supabase Managed PostgreSQL (`ap-southeast-1`) |
| **Commit** | `ca9c90a` (Merge PR #90: runtime `dotenv` fix, `mysql2@3.27.0` upgrade, sanitized `.env.example`, README deployment docs; code commit `a3decd3`) |
| **Deployed by** | Jake Roi Eloreta (GitHub Manager / Vercel project owner; confirm exact dashboard deployer if different) |
| **Date** | 2026-12-28 |
| **Schema** | Local MySQL/MariaDB: [`db/schema.sql`](../../db/schema.sql) + [`migrations/add_custody_receipt_columns.sql`](../../migrations/add_custody_receipt_columns.sql); Production PostgreSQL: [`supabase_schema.sql`](../../supabase_schema.sql) |
| **Smoke test** | [`smoke-test.md`](smoke-test.md) (`GET /health` -> `200 {"status":"ok"}`, `GET /dashboard` -> `302 /login?auth_required=1&next=%2Fdashboard`, 5 read-only live browser screenshots + isolated `66/66` automated suite) |
| **Audit** | [`audit.txt`](audit.txt) (230-commit secret scan PASS, `npm audit --omit=dev` -> `0 vulnerabilities`, `npm audit --audit-level=high` -> `0 high, 0 critical`, 2 dev-only moderate in `nodemon`/`minimatch`) |
| **Clean-clone check** | [`clean-clone-test.md`](clean-clone-test.md) (technical rehearsal PASS on `a3decd3`; peer sign-off pending) |

## 3. Vercel Rollback Steps

1. Open the Vercel project dashboard and go to **Deployments**.
2. Locate the last known healthy **Production** deployment prior to the faulty release.
3. Click the deployment menu (`...`) and select **Promote to Production** (or **Instant Rollback**).
4. Confirm the rollback action and wait for Vercel to switch the production alias.
5. Verify recovery by checking:
   - `GET https://projecthanap-campus-system.vercel.app/health` returns `200 {"status":"ok"}`.
   - `GET https://projecthanap-campus-system.vercel.app/` and `/catalog` load cleanly.
   - `GET https://projecthanap-campus-system.vercel.app/dashboard` redirects (`302`) to `/login?auth_required=1&next=%2Fdashboard`.
6. **Database note:** Rolling back Vercel does **not** automatically revert Supabase PostgreSQL schema changes. If a bad release included a destructive migration, restore from a Supabase backup or apply a tested reverse SQL script via **Supabase Dashboard -> SQL Editor**.
