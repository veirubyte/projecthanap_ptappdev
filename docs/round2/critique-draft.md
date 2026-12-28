# Lab 1.4 Round 2 Critique Draft: Campus Lost and Found

- **Target repository:** `https://github.com/Syph5000/campus-lost-and-found` (`main`)
- **Inspected commit SHA:** `df856299eb4b0ba52cdd1b771a05d5d38bfb315e` (`df85629`, PR `#61`)
- **Live staging URL:** `https://campus-lost-and-found-eka1.onrender.com` (entry `/portal`)
- **Test date:** 2026-12-28
- **Scope and safety note:** Only safe, non-destructive HTTP requests, read-only source inspection, and headless browser screenshots were performed. No records were created, modified, or deleted in the live database, and no cookies, session IDs, or CSRF token values are recorded in this document. Active exploit payloads such as SQL injection authentication-bypass strings (`' OR 1=1 --`) and `<script>` tags were intentionally **not** sent to the live staging server; instead, SQL parameterization was audited across all `models/*.js` and `scripts/*.js` files alongside a benign apostrophe login validation test (`o'brien@example.invalid`), and output escaping was audited across all `views/**/*.ejs` and `public/js/*.js` files alongside a harmless literal marker (`<probe-tag>`). No authenticated student or admin credentials were supplied, so post-login flows (such as verifying `IN-01` live as a student or viewing `/` while signed in) were checked via source code and test-suite inspection rather than live sign-in.

*(Note: Source paths cited in prose below, such as `models/itemModel.js` or `views/items.ejs`, refer to files inside `Syph5000/campus-lost-and-found` at commit `df85629`.)*

---

## 1. Round 1 Re-Check Table

### 1.1 Code Inspection Items (`IN-01` to `IN-08`)

Counterpart references in `docs/round2/critique-to-change.md` track `IN-01` to `IN-08` (all marked fixed on `main`) plus internal items `CR-01` to `CR-06` (all marked not changed).

| ID | Round 1 Summary | Status at `df85629` | Verification Basis (Source and Live Evidence) |
| --- | --- | --- | --- |
| **IN-01** | Report deletion not limited to administrators (Major, `#33`) | **Fixed (source & tests)** | `routes/items.js:27` mounts `requireRole('admin')` on `POST /items/:id/delete`. Unauthenticated live `POST /items/1/delete` without `_csrf` returns `403`. Authenticated student deletion was not tested live (no test credentials). |
| **IN-02** | Deletion permissions not mapped or tested (Minor, `#34`) | **Fixed (source & tests)** | `tests/routes.test.js:50-74` adds 5 parameterized cases covering student owner (`403`), other student (`403`), admin on open item (`302`, kept), admin on returned (`302`, deleted), and admin on claimed (`302`, deleted) with DB assertions. |
| **IN-03** | AI-assisted code and test coverage not documented (Trivial, `#35`) | **Partially fixed** | `docs/testing/lab12-coverage.md` maps AI-assisted areas to automated tests. However, `docs/testing/ai-assisted-development-log.md` still lists historical prompts/dates as unconfirmed, and `README.md:101` states the disclosure text still needs confirmation before submission. |
| **IN-04** | Recent-list query `LIMIT` not bound (Minor, `#36`) | **Fixed** | `models/itemModel.js:24-30` binds `LIMIT ?` with `[limit]`. Unused `claimModel.listRecent` was removed. |
| **IN-05** | Password limit checked in UTF-16 chars, not UTF-8 bytes (Minor, `#37`) | **Partially fixed** | `utils/validators.js:79` checks `Buffer.byteLength(password, 'utf8') > LIMITS.password.max` for registration, tested at 72/73 ASCII and UTF-8 bytes in `tests/validation.test.js:44-57`. Login (`utils/validators.js:104`) intentionally retains `password.length > 72` for legacy compatibility, and `scripts/create-admin.js:22` still uses `password.length > 72`. |
| **IN-06** | Unused model exports (Trivial, `#38`) | **Fixed** | `existsByStudentIdOrEmail` (`userModel.js`), `listForAdmin`, `countByStatus`, and `listRecent` (`claimModel.js`) are removed. Related residual dead code remains in `utils/loginLimiter.js:47-48` and unused CSS classes (`public/css/style.css:1988-1990`). |
| **IN-07** | Unclear browse type filter name (Trivial, `#39`) | **Partially fixed** | `controllers/itemController.js:60` renamed the local variable to `itemType`, but the URL query parameter and template key remain `status` and filter `items.item_type`. Confirmed live: `GET /items?status=lost` renders a `Claimed` item ([`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png)). |
| **IN-08** | Login and claim review mixed responsibilities (Trivial, `#40`) | **Fixed** | `controllers/authController.js:77-137` separates `authenticate` and `startSession`; `models/claimModel.js:60-130` separates `lockClaim`, `applyDecision`, and `review` inside one transaction, with tests in `tests/routes.test.js:97-133`. |

### 1.2 Heuristic Evaluation Items (`HE-01` to `HE-10`)

Note: The counterpart `docs/round2/critique-to-change.md` does not list `HE-01` to `HE-10`. Checking `df85629` and live responses shows 9 items still open and 1 partially addressed:

| ID | Round 1 Summary | Status at `df85629` | Verification Basis (Source and Live Evidence) |
| --- | --- | --- | --- |
| **HE-01** | Submit button always displays `"Uploading..."` with no `pageshow` reset | **Still open** | `public/js/script.js:77-80` still unconditionally sets `submitBtn.textContent = 'Uploading...'` and registers no `pageshow` handler. |
| **HE-02** | Home chips mismatch user goal; `?status=` conflates `item_type` and `status` | **Partially fixed** | `views/index.ejs:33-38` now routes Home chips to `/report?type=lost` and `/report?type=found`. However, `/items?status=lost` still filters `item_type` instead of `status` and displays a `Claimed` badge live ([`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png)). |
| **HE-03** | Missing Clear/Reset filter controls and claim withdraw action | **Still open** | `views/items.ejs:42-46` and `views/admin/items.ejs:15-24` lack a Clear link (confirmed live in [`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png) and [`screenshots/r2-03-items-search-escaped.png`](screenshots/r2-03-items-search-escaped.png)). `routes/claims.js:6-10` still has no withdraw route. |
| **HE-04** | Inconsistent `novalidate` usage; case-mismatched hero background asset | **Still open (live 404)** | `public/css/style.css:272` references `/images/cspc-campus.jpg` while the file is `public/images/cspc-campus.JPG`. Live `HEAD /images/cspc-campus.jpg` returns **404**; `HEAD /images/cspc-campus.JPG` returns **200**. `views/claim.ejs:20` still omits `novalidate`. |
| **HE-05** | No confirmation on `Mark as returned` / `Approve` / `Reject`; date omits `min`/`max` | **Still open** | `views/report.ejs:91-97` omits `min`/`max`; `views/item-details.ejs:62-67, 157-169` submits status/claim changes with no confirmation; `views/admin/users.ejs:34` uses generic `confirm()` without the user name. |
| **HE-06** | Missing field-length hints on Report form and item context on Claim form | **Still open** | `views/report.ejs:41-87` omits helper text for `title`, `description`, and `location`; `views/claim.ejs:9-10` displays `item.title` only. |
| **HE-07** | Non-clickable Admin KPI cards, 200-row cap without pagination, no category filter | **Still open** | `views/admin/dashboard.ejs:15-21` renders `div.admin-stat` (not links); `models/itemModel.js:164` hard-caps `LIMIT 200`; `views/items.ejs:42-46` has no category filter. |
| **HE-08** | Sub-AA color contrast, `9px` mobile labels, and `outline: none` focus rules | **Still open (live verified)** | `public/css/style.css:11, 330, 481, 634-641, 1123, 1147, 1154, 1193, 1442, 1568` unchanged. Live computed CSS on `/items` shows `rgb(120, 132, 154)` (`3.77:1`) and `outlineStyle: "none"` ([`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png)). |
| **HE-09** | Failed login wipes email; top-only errors; CSRF `403` lacks retry link | **Still open (live verified)** | `controllers/authController.js:140-141` still omits `email` on render; live `401` wipes input ([`screenshots/r2-04-login-error-he09.png`](screenshots/r2-04-login-error-he09.png)). Live `403` CSRF page ([`screenshots/r2-05-csrf-403.png`](screenshots/r2-05-csrf-403.png)) offers only `Back to Home` (`href="/"`). |
| **HE-10** | Hidden Student ID format hint (`title` attribute only); missing pickup/how-it-works note | **Still open** | `views/register.ejs:73` keeps format example inside hover-only `title`. `views/portal.ejs` and `views/my-reports.ejs` omit process/office pickup details ([`screenshots/r2-01-portal.png`](screenshots/r2-01-portal.png)). |

---

## 2. Round 2 Critique Findings (`R2-01` to `R2-10`)

Every finding below follows the required five-part structure: **Steps**, **Result**, **Violates**, **Severity**, and **Recommend**.

### `R2-01` - Hero background image returns HTTP `404` on Render due to filename case mismatch
- **Steps:**
  1. Compare `public/css/style.css:272` against the filename committed in `public/images/`.
  2. Send `HEAD https://campus-lost-and-found-eka1.onrender.com/images/cspc-campus.jpg` and `HEAD .../images/cspc-campus.JPG`.
- **Result:** `style.css:272` requests `url("/images/cspc-campus.jpg")`, which returns **HTTP `404`** (`content-type: text/html; charset=utf-8`) on the case-sensitive Linux host, while `public/images/cspc-campus.JPG` returns **HTTP `200`** (`content-type: image/jpeg`). Every signed-in Home (`/`) load fails to render the hero background photograph. (Also reinforces `R2-02`, because the `404` falls through to EJS rendering and creates a session cookie.)
- **Violates:** Production asset reliability; cross-platform filename consistency (`HE-04`).
- **Severity:** **Major**
- **Recommend:** Rename `public/images/cspc-campus.JPG` to lowercase `public/images/cspc-campus.jpg` using `git mv` (using a two-step rename on Windows so Git records the case change) and add a smoke-test check verifying all static assets referenced by `style.css` return `200`.

### `R2-02` - Unauthenticated GET requests and 404s eagerly create session cookies and database rows
- **Steps:**
  1. Inspect `middleware/csrf.js:15-24` and `app.js:61-75`.
  2. Send unauthenticated requests without cookies to `GET /portal`, `GET /items`, `GET /does-not-exist-r2`, and `HEAD /images/cspc-campus.jpg` (`404`), and inspect `Set-Cookie` headers (values redacted).
- **Result:** All four responses return `Set-Cookie: connect.sid=[REDACTED]; Path=/; ...; HttpOnly; Secure; SameSite=Lax`, even though `middleware/csrf.js:15-16` states the getter is lazy so pages without forms do not create a session. In contrast, `GET /health` and `HEAD /images/cspc-campus.JPG` (`200`) do not set a cookie because they do not call `res.render()`. Defining `res.locals.csrfToken` with `enumerable: true` causes Express/EJS to evaluate the getter when copying locals on every rendered view (including `404` error pages), writing a new row into the TiDB `sessions` table per unauthenticated hit. This matches `docs/deployment/smoke-test.md:32`, which noted 24 stored session rows after brief testing.
- **Violates:** Resource efficiency and OWASP Session Management best practices (do not allocate persistent server-side sessions for anonymous read-only views or `404` responses).
- **Severity:** **Major**
- **Recommend:** Make `res.locals.csrfToken` non-enumerable (`enumerable: false`), or better, expose a helper function `csrfToken()` and call it only inside templates that render a `<form>` (`login`, `register`, `report`, `claim`, `item-details`, `admin/*`, and signed-in `navbar`). Add a route test confirming `GET /portal`, `GET /items`, and `GET /missing` do not emit `Set-Cookie`.

### `R2-03` - Missing HTTP security response headers and `X-Powered-By: Express` exposed
- **Steps:**
  1. Inspect `package.json` and `app.js` for security-header middleware.
  2. Inspect response headers on live `GET /portal`, `GET /items`, `GET /login`, and `POST /login`.
- **Result:** Every inspected response sends `x-powered-by: Express` and omits `x-content-type-options`, `x-frame-options`, `content-security-policy`, `referrer-policy`, and `strict-transport-security`. (Cookie flags themselves are properly set: `HttpOnly; Secure; SameSite=Lax`, and authenticated routes send `Cache-Control: no-store` at `app.js:162-165`.)
- **Violates:** OWASP Secure Headers / defense-in-depth against clickjacking, MIME sniffing, referrer leakage, and script injection.
- **Severity:** **Major**
- **Recommend:** Add `app.disable('x-powered-by')` and configure `helmet` (with a `Content-Security-Policy` that allows self-hosted CSS/JS/images and accounts for inline `onsubmit`/`onerror` attributes once moved to external JS), plus `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`), `Referrer-Policy: strict-origin-when-cross-origin`, and `Strict-Transport-Security`.

### `R2-04` - Sub-AA color contrast, `9px` mobile labels, and stripped native focus outlines
- **Steps:**
  1. Compute WCAG 2.1 contrast ratios for exact hex values in `public/css/style.css`.
  2. Open `https://campus-lost-and-found-eka1.onrender.com/items?status=lost` in headless Edge (`1440x900`), focus the search input, and inspect computed styles; inspect [`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png) and [`screenshots/r2-04-login-error-he09.png`](screenshots/r2-04-login-error-he09.png).
- **Result:** Multiple text and status tokens fall below WCAG 2.1 AA (`4.5:1` normal text):
  - `--text-muted: #78849a` (`style.css:11`, live computed `rgb(120, 132, 154)`) = **3.77:1** on `#ffffff`, **3.58:1** on `#f7f9fc`
  - `.auth-subtitle` `#78869e` (`style.css:1123`) = **3.68:1**
  - `.auth-divider` `#8290a8` (`style.css:1193`) = **3.23:1**
  - `input::placeholder` `#9aa7bb` (`style.css:1154`) = **2.44:1**
  - `.status-badge.found` `#218653` on `#e3f5e9` (`style.css:639-641`) = **4.02:1**
  - `.status-badge.lost` `#bd4058` on `#fce8eb` (`style.css:634-636`) = **4.43:1**
  - Mobile statistic labels use `font-size: 9px` (`style.css:481`).
  - Inputs at `style.css:330, 1147, 1442, 1568` apply `outline: none`. Live computed style on the focused `/items` search box returned `outlineStyle: "none"` and `boxShadow: "rgba(177, 201, 242, 0.25) 0px 0px 0px 3px"`, which is low-contrast and removed in forced-colors/High Contrast mode.
- **Violates:** WCAG 2.1 AA `1.4.3` Contrast (Minimum), `2.4.7` Focus Visible, and readable mobile typography (`HE-08`).
- **Severity:** **Major**
- **Recommend:** Darken `--text-muted` to `#526077` or darker (`>6:1`), placeholders to `#64748b`, `.status-badge.found` to `#166534`, and `.status-badge.lost` to `#9f1239`; raise mobile stat labels to at least `11px`; replace `outline: none` with `:focus-visible { outline: 2px solid #102a56; outline-offset: 2px; }`.

### `R2-05` - Login wipes submitted email on failure and returns contradictory error text on over-long passwords
- **Steps:**
  1. Fetch `GET /login?as=student` with a cookie jar to obtain a valid `_csrf` token.
  2. Submit `POST /login` with non-existent email `r2-screenshot-check@example.invalid` and password `DummyPassword1` ([`screenshots/r2-04-login-error-he09.png`](screenshots/r2-04-login-error-he09.png)).
  3. Submit `POST /login` with a 600-character non-existent email and 600-character dummy password.
- **Result:** Step 2 returns **HTTP `401`** with `"Invalid email or password."` and leaves `input#email` empty (`emailValueAfterError: ""`), forcing users to retype their address. Step 3 returns **HTTP `400`** with `"Please fix the following: Please enter a valid email address. Invalid email or password."` because `utils/validators.js:104` emits `"Invalid email or password."` as a format-validation error when `password.length > 72`.
- **Violates:** Nielsen `#9` Help Users Recognize, Diagnose, and Recover from Errors (`HE-09`).
- **Severity:** **Major**
- **Recommend:** Pass the trimmed, capped submitted `email` back to `views/login.ejs` (`value="<%= typeof email !== 'undefined' ? email : '' %>"`) on `400`/`401`/`403`/`429` responses (never echoing the password). Separate validation messaging clearly or return a single generic `401` when credentials fail format checks to avoid contradictory two-bullet banners.

### `R2-06` - Browse filter `?status=lost` filters `item_type` instead of `status` and reflects arbitrary values
- **Steps:**
  1. Open `https://campus-lost-and-found-eka1.onrender.com/items?status=lost` ([`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png)).
  2. Send `GET /items?status=%3Cprobe-tag%3E`.
- **Result:** Step 1 returns **HTTP `200`** with `Lost Items` active, but the first displayed card (`testing`, `library`) carries a yellow **`Claimed`** badge (`badges: ["Claimed", "Lost", "Lost"]`). `controllers/itemController.js:60` passes `req.query.status` as `type` to `itemModel.search`, which filters `items.item_type`. Step 2 returns **HTTP `200`** with `<probe-tag>` safely HTML-escaped (`&lt;probe-tag&gt;`), confirming no XSS, but reflects unvalidated values into `<input type="hidden" name="status">`.
- **Violates:** Nielsen `#2` Match Between System and the Real World (`HE-02`, `IN-07` partial) and strict query-parameter allow-listing.
- **Severity:** **Minor**
- **Recommend:** Rename the type parameter to `?type=lost|found`, allow-list it against `['', 'lost', 'found']`, and add an optional separate `?status=open|claimed|returned` filter if closed items should be browsable.

### `R2-07` - Missing-CSRF `403` error page gives no direct return or retry link
- **Steps:**
  1. Open `https://campus-lost-and-found-eka1.onrender.com/login?as=student`.
  2. Remove the hidden `_csrf` input in the DOM and submit dummy credentials (`r2-nocsrf-shot@example.invalid` / `DummyPassword1`), matching our raw `POST /login` probe without `_csrf` ([`screenshots/r2-05-csrf-403.png`](screenshots/r2-05-csrf-403.png)).
- **Result:** The server correctly rejects the request with **HTTP `403`** (`"Your form expired or was invalid. Please go back, refresh the page and try again."`). However, `views/error.ejs:9` offers only `<a href="/">Back to Home</a>`. For logged-out visitors, `/` redirects (`302`) to `/portal`, not back to `/login?as=student`.
- **Violates:** Nielsen `#9` Help Users Recognize, Diagnose, and Recover from Errors (`HE-09`).
- **Severity:** **Minor**
- **Recommend:** Provide a context-aware retry link (for example, `Back to Sign in` when the CSRF failure occurred on `/login`, or `Browse Items`) alongside `Back to Home`.

### `R2-08` - Browse and Admin item lists lack Clear/Reset filter controls, and claimants cannot withdraw pending claims
- **Steps:**
  1. Open `/items?status=lost` ([`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png)) and `/items?search=%3Cprobe-tag%3E` ([`screenshots/r2-03-items-search-escaped.png`](screenshots/r2-03-items-search-escaped.png)).
  2. Inspect `views/admin/items.ejs:15-24` and `routes/claims.js:6-10`.
- **Result:** Neither `/items` nor `/admin/items` displays a `Clear filters` / `Reset` link (`hasClearLink: false`). Clicking `All Items` retains the active search text. In `routes/claims.js:6-10`, claimants have no endpoint to cancel a pending claim submitted by mistake.
- **Violates:** Nielsen `#3` User Control and Freedom (`HE-03`).
- **Severity:** **Minor**
- **Recommend:** Render a `Clear` link pointing to `/items` (or `/admin/items`) whenever `search` or `status` is non-empty, and add a CSRF-protected, claimant-only `POST /claims/:id/withdraw` route for `pending` claims.

### `R2-09` - Multi-record actions lack confirmation, report date omits bounds, and submit text always says `"Uploading..."`
- **Steps:**
  1. Inspect `views/item-details.ejs:62-67, 157-169`, `views/admin/users.ejs:34`, `views/report.ejs:91-97`, and `public/js/script.js:77-80` at `df85629`.
- **Result:** `Mark as returned` (which auto-rejects pending claims in `models/itemModel.js:121-124`), `Approve` (which rejects competing pending claims in `models/claimModel.js:79-83`), and `Reject` submit on a single click without confirmation. `views/admin/users.ejs:34` uses generic `confirm('Change the role of this user?')` without naming the user. `views/report.ejs:91-97` omits `min`/`max` date attributes matching `maxReportAgeDays: 730`, and `public/js/script.js:79` always sets the button label to `'Uploading...'` even when no photo is attached, with no `pageshow` reset.
- **Violates:** Nielsen `#5` Error Prevention (`HE-05`) and `#1` Visibility of System Status (`HE-01`).
- **Severity:** **Minor**
- **Recommend:** Add `min`/`max` attributes to `#date_lost_found`, add explicit confirmations naming the affected item/user and side effects for state-changing actions, update the button label conditionally (`'Uploading photo...'` vs `'Submitting...'`), and restore it on `pageshow`.

### `R2-10` - Residual code-hygiene and documentation drift items
- **Steps:**
  1. Inspect `utils/loginLimiter.js:44-51`, `scripts/create-admin.js:22`, `README.md:30-31`, `docs/round2/sprint-review.md:19-23`, and `docs/testing/inspection-tracker.md:1, 3, 39-44`.
- **Result:**
  - `utils/loginLimiter.js:47-48` guards `attempts.delete(key)` with `if (!entry.lockedUntil && entry.count === 0)` inside `if (!entry.lockedUntil || entry.lockedUntil < now)`, so expired lock entries are never removed by the sweep.
  - `scripts/create-admin.js:22` checks `password.length > 72` (UTF-16) rather than `Buffer.byteLength(password, 'utf8') > 72`.
  - `docs/round2/sprint-review.md:19` lists `Commit shown: 4d63d27` (behind current `main` `df85629`) and leaves `Local backup tested on (date):` blank.
  - `README.md:30-31` duplicates numbered step `8.` in the setup guide.
  - `docs/testing/inspection-tracker.md:1` and `docs/testing/lab12-coverage.md:14` contain replacement `?` characters instead of punctuation separators, and `docs/testing/inspection-tracker.md:3` still states `GitHub closure awaits merge` with walkthrough fields marked `Pending`.
  - Minor note on `EMAIL_PATTERN` (`utils/validators.js:6`): benign apostrophe email `o'brien@example.invalid` returned `400` (`"Please enter a valid email address."`); no database error occurred, though RFC 5322 permits apostrophes in local parts.
- **Violates:** Code maintainability, documentation accuracy, and handover readiness.
- **Severity:** **Trivial**
- **Recommend:** Simplify the sweep condition in `utils/loginLimiter.js` to remove entries where `(entry.lockedUntil && entry.lockedUntil < now) || (!entry.lockedUntil && entry.count === 0)`, align `scripts/create-admin.js` to UTF-8 byte length, fill in the Sprint Review commit/backup date, fix README numbering, and clean up the `?` encoding artifacts and pending status lines.

---

## 3. Verified Passing Controls (Round 2 Positive Checks)

The following live and static checks passed with no issues found:
- **CSRF enforcement:** `POST /login`, `POST /register`, and `POST /items/1/delete` without `_csrf` all returned **`403`** ([`screenshots/r2-05-csrf-403.png`](screenshots/r2-05-csrf-403.png)).
- **ID manipulation handling:** `GET /items/999999`, `/items/0`, `/items/abc`, `/items/-1`, `/items/1`, and `/claims/1` all returned clean **`404`** pages with no stack traces, SQL errors, or internal paths. Live `GET /items/60002` returned `200`.
- **Unauthenticated route protection:** `GET /admin`, `/admin/dashboard`, `/admin/items`, `/admin/users`, `/admin/claims`, `/my-reports`, `/report`, `/items/1/edit`, and `/claims/new/1` all redirected (`302`) to `/login`. Non-existent `/admin/*` paths also redirected before routing, avoiding admin-route enumeration.
- **Output escaping & XSS review:** All 39 `<%-` occurrences in `views/**/*.ejs` are strictly `<%- include(...) %>` partial includes; zero `innerHTML`, `outerHTML`, `document.write`, `insertAdjacentHTML`, or `eval(` calls exist in `public/` or `views/`. Live `GET /items?search=%3Cprobe-tag%3E` rendered `&lt;probe-tag&gt;` literally with `injectedTagCount: 0` ([`screenshots/r2-03-items-search-escaped.png`](screenshots/r2-03-items-search-escaped.png)).
- **SQL parameterization audit:** Every dynamic runtime query in `models/itemModel.js`, `models/claimModel.js`, `models/userModel.js`, and `scripts/create-admin.js` uses `?` placeholders (including `LIMIT ?` under `IN-04`).
- **Over-long query handling:** `GET /items?search=<600 x's>` returned `200` and truncated the echoed search term to `100` characters (`cleanSearch`).
- **Cookie attributes:** `connect.sid` is issued with `HttpOnly`, `Secure`, and `SameSite=Lax` (values redacted).
- **Cold-start note (known limitation `CR-06`):** First `GET /health` after idle took `13.65s` and returned `200 {"status":"ok"}`; subsequent requests completed in `73ms` to `174ms`.

---

## 4. Safe Probe Log Summary (Cookies and Tokens Redacted)

| Request | Status | Latency | Location / Key Observation |
| --- | :---: | :---: | --- |
| `GET /health` | `200` | `13652ms` | `{"status":"ok"}` (cold wake), no `Set-Cookie`, `X-Powered-By: Express` |
| `GET /portal` | `200` | `98ms` | `Set-Cookie: connect.sid=[REDACTED]; HttpOnly; Secure; SameSite=Lax` |
| `GET /` | `302` | `73ms` | `Location: /portal` |
| `GET /items` | `200` | `174ms` | `3 items found`, IDs `60002`, `60001`, `30001`, emits `Set-Cookie` |
| `GET /items/60002` | `200` | - | Existing item renders cleanly |
| `GET /login` | `200` | `120ms` | Login form with `_csrf` token |
| `GET /login?as=student` | `200` | `112ms` | Student login form ([`screenshots/r2-04-login-error-he09.png`](screenshots/r2-04-login-error-he09.png) baseline) |
| `GET /register` | `200` | `115ms` | Registration form |
| `GET /does-not-exist-r2` | `404` | `92ms` | Generic `404`, emits `Set-Cookie` |
| `HEAD /images/cspc-campus.jpg` | `404` | `101ms` | Broken hero asset (`R2-01`), `text/html`, emits `Set-Cookie` (`R2-02`) |
| `HEAD /images/cspc-campus.JPG` | `200` | `122ms` | `image/jpeg`, no `Set-Cookie` |
| `HEAD /images/campus.jpg` | `200` | `119ms` | `image/jpeg`, no `Set-Cookie` |
| `HEAD /images/logo.png` | `200` | `103ms` | `image/png`, no `Set-Cookie` |
| `GET /items/999999` | `404` | `151ms` | `Item not found.` |
| `GET /items/0` | `404` | `134ms` | `Item not found.` |
| `GET /items/abc` | `404` | `100ms` | `Item not found.` |
| `GET /items/-1` | `404` | `103ms` | `Item not found.` |
| `GET /items/1` | `404` | `91ms` | `Item not found.` |
| `GET /claims/1` | `404` | `96ms` | `The page you are looking for does not exist.` |
| `GET /claims/new/1` | `302` | `104ms` | `Location: /login` |
| `GET /items/1/edit` | `302` | `92ms` | `Location: /login` |
| `GET /admin` | `302` | `80ms` | `Location: /login` |
| `GET /admin/dashboard` | `302` | `96ms` | `Location: /login` |
| `GET /admin/items` | `302` | `100ms` | `Location: /login` |
| `GET /admin/users` | `302` | `81ms` | `Location: /login` |
| `GET /admin/claims` | `302` | `87ms` | `Location: /login` |
| `GET /my-reports` | `302` | `103ms` | `Location: /login` |
| `GET /report` | `302` | `95ms` | `Location: /login` |
| `POST /login` (no `_csrf`) | `403` | `138ms` | CSRF rejected ([`screenshots/r2-05-csrf-403.png`](screenshots/r2-05-csrf-403.png)) |
| `POST /register` (no `_csrf`) | `403` | `91ms` | CSRF rejected |
| `POST /items/1/delete` (no `_csrf`) | `403` | `98ms` | CSRF rejected |
| `GET /items?q=<600 x's>` | `200` | `89ms` | `q` unused, not echoed |
| `GET /items?search=<600 x's>` | `200` | `96ms` | Truncated to `100` chars |
| `GET /items?q=%3Cprobe-tag%3E` | `200` | `111ms` | `q` unused, not echoed |
| `GET /items?search=%3Cprobe-tag%3E` | `200` | `108ms` | Escaped `&lt;probe-tag&gt;`, `injectedTagCount: 0` ([`screenshots/r2-03-items-search-escaped.png`](screenshots/r2-03-items-search-escaped.png)) |
| `GET /items?status=%3Cprobe-tag%3E` | `200` | `119ms` | Escaped `&lt;probe-tag&gt;` in hidden input (`R2-06`) |
| `GET /items?status=lost` | `200` | `99ms` | Shows `["claimed","lost","lost"]`, no Clear link ([`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png)) |
| `POST /login` (valid `_csrf`, 600-char email & password) | `400` | `83ms` | Two errors incl. `"Invalid email or password."`; email wiped (`R2-05`) |
| `POST /login` (valid `_csrf`, `o'brien@example.invalid`) | `400` | `98ms` | `"Please enter a valid email address."`; email wiped; no SQL error |
| `POST /login` (valid `_csrf`, nonexistent valid email) | `401` | `132ms` | `"Invalid email or password."`; email wiped ([`screenshots/r2-04-login-error-he09.png`](screenshots/r2-04-login-error-he09.png)) |

---

## 5. Captured Screenshot Artifacts

All 5 PNGs are stored under [`screenshots/`](screenshots/) (`1440x900`, headless Edge, zero cookies or credentials shown):

1. [`screenshots/r2-01-portal.png`](screenshots/r2-01-portal.png) - Live `/portal` entry screen (clean portal layout; `HE-10` process/pickup context omission)
2. [`screenshots/r2-02-items-status-lost.png`](screenshots/r2-02-items-status-lost.png) - Live `/items?status=lost` (proves `R2-06`/`HE-02` `Claimed` badge inside `Lost Items`, `R2-08`/`HE-03` no Clear link, `R2-04`/`HE-08` contrast and faint focus glow)
3. [`screenshots/r2-03-items-search-escaped.png`](screenshots/r2-03-items-search-escaped.png) - Live `/items?search=%3Cprobe-tag%3E` (proves EJS HTML escaping, zero tag injection)
4. [`screenshots/r2-04-login-error-he09.png`](screenshots/r2-04-login-error-he09.png) - Live `/login` after failed `401` sign-in (proves `R2-05`/`HE-09` wiped email field and `R2-04`/`HE-08` pale placeholder/divider/subtitle contrast)
5. [`screenshots/r2-05-csrf-403.png`](screenshots/r2-05-csrf-403.png) - Live `403` CSRF rejection page (proves CSRF enforcement and `R2-07` missing direct return/retry link)

![Live portal entry screen](screenshots/r2-01-portal.png)
![Live items status lost filter](screenshots/r2-02-items-status-lost.png)
![Live items search HTML escaping](screenshots/r2-03-items-search-escaped.png)
![Live login error wiped email](screenshots/r2-04-login-error-he09.png)
![Live CSRF 403 error page](screenshots/r2-05-csrf-403.png)

---

## 6. Summary Counts

- **Round 1 `IN-01` to `IN-08` re-check:** 5 Fixed (`IN-01`, `IN-02`, `IN-04`, `IN-06`, `IN-08`) · 3 Partially fixed (`IN-03`, `IN-05`, `IN-07`) · 0 Unaddressed
- **Round 1 `HE-01` to `HE-10` re-check:** 0 Fixed · 1 Partially fixed (`HE-02`) · 9 Still open (`HE-01`, `HE-03` to `HE-10`)
- **Round 2 findings (`R2-01` to `R2-10`):** **0 Critical · 5 Major · 4 Minor · 1 Trivial** (10 total, all with complete 5-part format)
- **Live probes logged:** 40 requests (redacted, non-destructive)
