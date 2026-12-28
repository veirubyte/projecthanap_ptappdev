# Post-Deployment Smoke Test Record

- **Live Site URL:** `https://projecthanap-campus-system.vercel.app`
- **Verified Commit on `main`:** `ca9c90a` (PR #90; runtime fixes from `a3decd3`)
- **Execution Date (UTC):** 2026-12-28
- **Policy:** Live production checks were strictly **read-only** so no fake accounts, test claims, or fictional item reports polluted the production Supabase database. Authenticated and write flows are verified against the isolated `campus_system_test` database (MariaDB `10.4.32`).

## 1. Live HTTPS `curl` Smoke Checks (Redacted)

Executed at `2026-12-28T11:28:08Z`. Cookie values stripped before saving.

### `GET /health`

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Security-Policy: default-src 'self';base-uri 'self';font-src 'self' https://fonts.gstatic.com data:;form-action 'self';frame-ancestors 'self';img-src 'self' data: blob: https: http:;object-src 'none';script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.tailwindcss.com https://unpkg.com;script-src-attr 'unsafe-inline';style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;upgrade-insecure-requests;connect-src 'self'
Referrer-Policy: no-referrer
Server: Vercel
Set-Cookie: connect.sid=<REDACTED_TOKEN>; Path=/; Expires=Mon, 04 Jan 2027 11:28:08 GMT; HttpOnly; Secure; SameSite=Lax
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN

{"status":"ok"}
```

**Result:** PASS (`200 OK`, exact JSON `{"status":"ok"}`, HTTPS HSTS and `HttpOnly; Secure; SameSite=Lax` cookie attributes confirmed).

### `GET /dashboard` (unauthenticated)

```http
HTTP/1.1 302 Found
Cache-Control: no-store, no-cache, must-revalidate, private
Content-Type: text/plain; charset=utf-8
Location: /login?auth_required=1&next=%2Fdashboard
Referrer-Policy: no-referrer
Server: Vercel
Set-Cookie: connect.sid=<REDACTED_TOKEN>; Path=/; Expires=Mon, 04 Jan 2027 11:28:09 GMT; HttpOnly; Secure; SameSite=Lax
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN

Found. Redirecting to /login?auth_required=1&next=%2Fdashboard
```

**Result:** PASS (`302 Found` redirect to `/login?auth_required=1&next=%2Fdashboard` with `Cache-Control: no-store, no-cache, must-revalidate, private`).

## 2. Live Read-Only HTTPS Browser Checks

| # | Route | Check Performed | Result | Screenshot |
|---:|---|---|---|---|
| 1 | `/` | Landing page loads over HTTPS with `Enter Project HANAP` and `Browse Catalog` CTAs and CSPC branding. | PASS | [`smoke-01-landing.png`](screenshots/smoke-01-landing.png) |
| 2 | `/catalog` | Public catalog renders 8 recent campus posts, search bar, `All`/`Lost`/`Found` filter toggle, category and date dropdowns, `Filter`, `Report Lost`, `Sign In`, `Create Account`, and `Campus Helpers` banner (`10 Successful Returns`). | PASS (with observation below) | [`smoke-02-catalog.png`](screenshots/smoke-02-catalog.png) |
| 3 | `/login` | Dual-tab login screen renders `Institution` and `Guest` tabs, email/password fields, `Keep me signed in`, `Forgot Password?`, `Sign In to HANAP`, and `Continue with Google`. | PASS | [`smoke-03-login.png`](screenshots/smoke-03-login.png) |
| 4 | `/dashboard` (unauthenticated) | Browser follows redirect to `/login?auth_required=1&next=%2Fdashboard` and shows the `Sign in required` modal with `Continue to Sign In`. | PASS | [`smoke-04-protected-redirect.png`](screenshots/smoke-04-protected-redirect.png) |
| 5 | `/claims/guest-claim` | Guest Security Desk Routing guide renders the 4-step verification procedure, Security Office contact details, `Back to Catalog`, `Sign In (Student / Staff)`, and `Sign In as Guest`. | PASS | [`smoke-05-guest-claim.png`](screenshots/smoke-05-guest-claim.png) |

### Honest Live Observation (`smoke-02-catalog.png`)

On the live `/catalog` capture (`smoke-02-catalog.png`), two item cards (`red bag` and `ID Card`) display blank grey thumbnail boxes rather than the cube placeholder icon visible on `t-square` or uploaded photos visible on `School Bag` and `School ID`. Additionally, two `School ID` entries share identical sample content (`Auditorium`). No broken HTTP page or crash occurred, and this is logged as a minor media/data-hygiene observation for follow-up.

## 3. Authenticated & Write Smoke Checks (Verified in Isolated Test DB)

To avoid polluting the live production database with synthetic accounts or fake reports, all mutating and authenticated smoke checks were executed against the isolated `campus_system_test` MariaDB `10.4.32` database.

| Smoke Flow | Target Verification | Result | Evidence |
|---|---|---|---|
| Register (new account & domain rules) | Student/Staff and Guest registration validation and creation | PASS (isolated test / Lab 1.1) | [`../evidence/TC-009-registration.txt`](../evidence/TC-009-registration.txt) |
| Login (all seeded roles + invalid login parity) | `TC-004` (`s1`, `s2`, `staff1`, `admin1`, `guest1`), `TC-095` identical 401 alert | PASS (`66/66` Vitest) | [`../testing/test-run.txt`](../testing/test-run.txt) |
| Session persistence across restart | `user_sessions` count = 2, Node killed & restarted, same cookie returns `200`, no cookie returns `302` | PASS | [`audit.txt`](audit.txt) (Section 4) |
| Main task (create report, PRG, validate, claim) | `TC-028` valid `POST /items/report` (`303`), `TC-030` blank title (`422`), `M1` empty claim proof (`422`), `H-11` hashed answers | PASS (`66/66` Vitest) | [`../testing/test-run.txt`](../testing/test-run.txt) |
| Privileged / admin action & isolation | `TC-066` admin `/admin/dashboard` (`200`), `TC-084` student denied (`403`), `H-01` handover verification (`422` unchecked, single release checked), `H-04` atomic confirm vs reject | PASS (`66/66` Vitest) | [`../testing/test-run.txt`](../testing/test-run.txt) |
| Logout (`POST`-only with CSRF) | `H-03` `GET /logout` returns `405` keeping session; missing CSRF `POST` returns `403`; valid `POST` logs out | PASS (`66/66` Vitest) | [`../testing/test-run.txt`](../testing/test-run.txt) |
| Clean-clone production-only start | `npm ci --omit=dev` (0 vulns) + `npm start` + `GET /health` -> `200 {"status":"ok"}` | PASS | [`clean-clone-test.md`](clean-clone-test.md) |
