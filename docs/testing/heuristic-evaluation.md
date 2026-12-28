# Week 13 Nielsen Heuristic Evaluation (`HE-01`–`HE-10`)

- **Evaluated system (counterpart repository):** `https://github.com/Syph5000/campus-lost-and-found.git`
- **Inspected commit (exact):** `f8f25e1af75508feb0dfab3e5b7d6aad6346593b` (*Prepare Lab 1.2 walkthrough and counterpart inspection records*)
- **Evaluation date:** `2026-12-28`
- **Method:** Read-only static code, template, CSS, and client-JS evaluation across all routes, views, styles, and scripts (no live runtime session or meeting duration is claimed here).
- **Severity scale (Nielsen 0–4):** `0` = Not a usability problem · `1` = Cosmetic · `2` = Minor · `3` = Major · `4` = Usability catastrophe
- **Findings summary:** **10 findings** — `0` Catastrophe (`4`) · **`3` Major (`3`)** · **`7` Minor (`2`)** · `0` Cosmetic (`1`) · `0` Not a problem (`0`). All 10 canonical Nielsen heuristics (`#1`–`#10`) are represented.

> Related Lab 1.2 counterpart code inspection findings (`IN-01`–`IN-05`) and the verified 10-item checklist matrix (`a`–`j`) are documented separately in [inspection-report.md](inspection-report.md).

## Summary Table

| ID | Nielsen Heuristic | Screen / Route (`file:line`) | Severity |
| --- | --- | --- | :---: |
| **HE-01** | #1 Visibility of System Status | Report / Edit form (`public/js/script.js:61-80`, `views/report.ejs:126`) | **2** (Minor) |
| **HE-02** | #2 Match Between System and the Real World | Home & Browse (`views/index.ejs:33-38`, `views/items.ejs:6-12, 42-46`, `models/itemModel.js:52-55`) | **2** (Minor) |
| **HE-03** | #3 User Control and Freedom | Browse, Admin Reports, My Claims (`views/items.ejs:8-11, 26-46`, `views/admin/items.ejs:15-24`, `views/my-reports.ejs:50-75`, `routes/claims.js:6-10`) | **2** (Minor) |
| **HE-04** | #4 Consistency and Standards | Forms & Hero CSS (`views/report.ejs:21`, `views/claim.ejs:20`, `views/register.ejs:53`, `views/login.ejs:60`, `public/css/style.css:272`) | **2** (Minor) |
| **HE-05** | #5 Error Prevention | Report date, Item Details, Admin tables (`views/report.ejs:91-97`, `views/item-details.ejs:61-80, 134-141`, `views/admin/items.ejs:47`, `views/admin/users.ejs:34`) | **3** (Major) |
| **HE-06** | #6 Recognition Rather Than Recall | Report/Edit & Claim forms (`views/report.ejs:46, 59, 83, 101-118`, `views/claim.ejs:7-18, 34`) | **2** (Minor) |
| **HE-07** | #7 Flexibility and Efficiency of Use | Admin Dashboard/Reports & Browse (`views/admin/dashboard.ejs:15-21`, `views/admin/items.ejs:15-24, 59`, `views/items.ejs:42-46`, `config/constants.js:7-15`) | **2** (Minor) |
| **HE-08** | #8 Aesthetic and Minimalist Design | Global stylesheet (`public/css/style.css:11, 225-246, 330, 480-483, 634-641, 1123, 1147, 1154, 1193, 1442, 1568`) | **3** (Major) |
| **HE-09** | #9 Help Users Recognize, Diagnose, and Recover from Errors | Login, Report, Claim, Error (`controllers/authController.js:77-80`, `views/login.ejs:65-67`, `views/report.ejs:24, 118`, `middleware/csrf.js:46`, `views/error.ejs:9`) | **3** (Major) |
| **HE-10** | #10 Help and Documentation | Portal, Register, Item Details, My Claims (`views/portal.ejs:10-25`, `views/register.ejs:66-74`, `views/item-details.ejs:85-95`, `views/my-reports.ejs:63-72`) | **2** (Minor) |

---

## Detailed Findings

### `HE-01` — Submit button always displays `"Uploading…"` even with no photo, and never resets on history back

- **Finding ID:** `HE-01`
- **Nielsen Heuristic:** `#1 Visibility of System Status`
- **Screen / Route & `file:line`:** `GET/POST /report`, `GET/POST /items/:id/edit` — `public/js/script.js:77-80`, `views/report.ejs:126`
- **Severity:** **2** (Minor usability problem)
- **Verbatim Evidence:**
  ```js
  // Stop double submits while the upload is in progress
  submitBtn.disabled = true;
  submitBtn.textContent = 'Uploading…';
  ```
- **Recommendation:** Set the in-flight label based on actual activity (e.g., `input.files.length > 0 ? 'Uploading photo…' : 'Submitting…'` / `'Saving…'`), and add a `window.addEventListener('pageshow', ...)` handler to restore the original label and re-enable the submit button when restored from bfcache.

### `HE-02` — Filter label/URL conflate report *type* with *status*, and Home chips point opposite to user intent

- **Finding ID:** `HE-02`
- **Nielsen Heuristic:** `#2 Match Between System and the Real World`
- **Screen / Route & `file:line`:** `GET /` and `GET /items` — `views/index.ejs:33-38`, `views/items.ejs:6-12, 42-46`, `controllers/itemController.js:60-61`, `models/itemModel.js:52-55`
- **Severity:** **2** (Minor usability problem)
- **Verbatim Evidence:**
  ```ejs
  <!-- views/index.ejs:33-38 -->
  <a href="/items?status=lost" class="hero-chip">I Lost Something</a>
  <a href="/items?status=found" class="hero-chip">I Found Something</a>
  ```
  ```js
  // models/itemModel.js:52-55
  if (type === 'lost' || type === 'found') {
      sql += ' AND items.item_type = ?';
      params.push(type);
  }
  ```
- **Recommendation:** Rename the query parameter to `type` (separate from item `status`: open/claimed/returned) so closed items do not misleadingly show under "Lost Items" / "Found Items" without clarity; route "I Lost Something" to `/items?type=found` (plus a "Report it lost" link) and "I Found Something" to `/report` (or matching open lost reports) to match the user's real-world goal.

### `HE-03` — Missing filter Clear/Reset controls and no way to withdraw a pending claim

- **Finding ID:** `HE-03`
- **Nielsen Heuristic:** `#3 User Control and Freedom`
- **Screen / Route & `file:line`:** `GET /items`, `GET /admin/items`, `GET /my-reports` — `views/items.ejs:8-11, 26-46`, `views/admin/items.ejs:15-24`, `views/my-reports.ejs:50-75`, `routes/claims.js:6-10`
- **Severity:** **2** (Minor usability problem)
- **Verbatim Evidence:**
  ```ejs
  <!-- views/items.ejs:6-12 -->
  const filterLink = (type) => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (type) params.set('status', type);
      const query = params.toString();
      return '/items' + (query ? '?' + query : '');
  };
  ```
  Clicking "All Items" retains `search`; neither `/items` nor `/admin/items` renders a "Clear search/filters" link. `routes/claims.js:6-10` defines only `newForm`, `submit`, `approve`, and `reject` — no withdraw/cancel route for claimants.
- **Recommendation:** Add a "Clear" link pointing to `/items` and `/admin/items` whenever `search` or `status` is active, and add a `POST /claims/:id/withdraw` action (CSRF-protected, claimant-only) for `pending` claims.

### `HE-04` — Inconsistent form validation modes and case-mismatched hero background asset path

- **Finding ID:** `HE-04`
- **Nielsen Heuristic:** `#4 Consistency and Standards`
- **Screen / Route & `file:line`:** `/report`, `/claims/new/:id`, `/register`, `/login`, `/` — `views/report.ejs:21`, `views/claim.ejs:20`, `views/register.ejs:53`, `views/login.ejs:60`, `public/css/style.css:272` vs `public/images/cspc-campus.JPG`
- **Severity:** **2** (Minor usability problem)
- **Verbatim Evidence:**
  ```ejs
  <!-- views/report.ejs:21 -->
  <form action="<%= action %>" method="POST" enctype="multipart/form-data" class="form-card" id="report-form" novalidate>
  <!-- views/claim.ejs:20 (no novalidate) -->
  <form action="/claims/new/<%= item.id %>" method="POST" class="form-card">
  ```
  ```css
  /* public/css/style.css:272 (actual committed file: public/images/cspc-campus.JPG) */
  url("/images/cspc-campus.jpg") center 50% / cover no-repeat;
  ```
- **Recommendation:** Use one consistent validation UX across all forms (server-rendered inline errors + summary banner with `novalidate`, or matching accessible inline client validation), and rename `public/images/cspc-campus.JPG` to lowercase `.jpg` to match `style.css:272` on case-sensitive Linux servers.

### `HE-05` — Irreversible multi-record actions lack confirmation, date input omits bounds, and `confirm()` dialogs omit target names

- **Finding ID:** `HE-05`
- **Nielsen Heuristic:** `#5 Error Prevention`
- **Screen / Route & `file:line`:** `/report`, `/items/:id`, `/admin/items`, `/admin/users` — `views/report.ejs:91-97`, `views/item-details.ejs:61-80, 134-141`, `views/admin/items.ejs:47`, `views/admin/users.ejs:34`
- **Severity:** **3** (Major usability problem)
- **Verbatim Evidence:**
  ```ejs
  <!-- views/item-details.ejs:62-67 (no confirmation; models/itemModel.js:121-124 rejects all pending claims) -->
  <form method="POST" action="/items/<%= item.id %>/returned">
      <input type="hidden" name="_csrf" value="<%= csrfToken %>">
      <button type="submit" class="btn btn-secondary">Mark as returned</button>
  </form>
  ```
  ```ejs
  <!-- views/admin/users.ejs:34 -->
  onsubmit="return confirm('Change the role of this user?');"
  ```
  ```ejs
  <!-- views/report.ejs:91-97 (no min/max matching utils/validators.js:143-148) -->
  <input type="date" id="date_lost_found" name="date_lost_found" value="<%= form.date_lost_found || '' %>" required>
  ```
  `views/item-details.ejs:134-141` also submits `Approve`/`Reject` claim actions immediately on single click, even though approving one claim permanently rejects all competing pending claims (`models/claimModel.js:156-163`).
- **Recommendation:** Add `min`/`max` bounds on `#date_lost_found` matching the 730-day window; add accessible confirmation dialogs that explicitly name the item/user and side effects (e.g., *"Approve claim from [Name] on '[Title]'? This will reject N other pending claim(s)."*) for `Mark as returned`, `Approve`, `Reject`, `Delete`, and `Change Role`.

### `HE-06` — Missing field-length hints on Report/Edit form and missing item context on Claim form

- **Finding ID:** `HE-06`
- **Nielsen Heuristic:** `#6 Recognition Rather Than Recall`
- **Screen / Route & `file:line`:** `/report`, `/items/:id/edit`, `/claims/new/:id` — `views/report.ejs:46, 59, 83, 101-118`, `views/claim.ejs:7-18, 34`
- **Severity:** **2** (Minor usability problem)
- **Verbatim Evidence:**
  ```ejs
  <!-- views/report.ejs:41-49 (no hint, unlike views/claim.ejs:34) -->
  <input type="text" id="title" name="title" placeholder="e.g. Black wallet" minlength="3" maxlength="150" value="<%= form.title || '' %>" required>
  ```
  ```ejs
  <!-- views/claim.ejs:9-10 (title only — no thumbnail, location, category, or date) -->
  <p class="section-eyebrow">CLAIM THIS ITEM</p>
  <h2><%= item.title %></h2>
  ```
- **Recommendation:** Add concise visible helper hints for `title` (3–150 chars), `description` (10–2000 chars), and `location` (3–255 chars), plus live character counters where helpful. Render a compact item summary strip (photo, category, location, date) on `views/claim.ejs` so claimants recognize the exact record they are claiming. On Edit, auto-uncheck/disable `remove_image` when a replacement file is chosen.

### `HE-07` — Non-clickable Admin KPI cards, 200-row cap without pagination or pending-claims filter, and no category filter on Browse

- **Finding ID:** `HE-07`
- **Nielsen Heuristic:** `#7 Flexibility and Efficiency of Use`
- **Screen / Route & `file:line`:** `/admin`, `/admin/items`, `/items` — `views/admin/dashboard.ejs:15-21`, `views/admin/items.ejs:15-24, 59`, `views/items.ejs:42-46`, `config/constants.js:7-15`
- **Severity:** **2** (Minor usability problem)
- **Verbatim Evidence:**
  ```ejs
  <!-- views/admin/dashboard.ejs:15-21 -->
  <section class="admin-stats">
      <div class="admin-stat"><strong><%= userCount %></strong><span>Users</span></div>
      <div class="admin-stat"><strong><%= itemStats.total %></strong><span>Reports</span></div>
      <div class="admin-stat"><strong><%= itemStats.lost + itemStats.found %></strong><span>Open reports</span></div>
  ```
  ```ejs
  <!-- views/admin/items.ejs:59 -->
  <p class="hint">Showing up to 200 reports. A report can be deleted only after it is claimed or returned.</p>
  ```
- **Recommendation:** Turn admin dashboard KPI cards into links (styling already exists in `public/css/style.css:2101-2102` `a.admin-stat`), add server-side pagination and a "Pending claims" filter/queue for admins, and add a category filter on `/items` using `config/constants.js` `CATEGORIES`.

### `HE-08` — Sub-AA contrast ratios, `9px` mobile labels, and stripped focus outlines (`outline: none`)

- **Finding ID:** `HE-08`
- **Nielsen Heuristic:** `#8 Aesthetic and Minimalist Design`
- **Screen / Route & `file:line`:** Global stylesheet — `public/css/style.css:11, 225-246, 330, 480-483, 634-641, 1123, 1147, 1154, 1193, 1442, 1568`
- **Severity:** **3** (Major usability / accessibility problem)
- **Verbatim Evidence** (WCAG 2.1 contrast computed from exact hex values):
  - `--text-muted: #78849a;` (`style.css:11`) → **3.77:1** on `#ffffff`, **3.58:1** on `#f7f9fc` (fails AA 4.5:1)
  - `.auth-subtitle` `#78869e` (`style.css:1123`) → **3.68:1**; `.auth-divider` `#8290a8` (`style.css:1193`) → **3.23:1**; `input::placeholder` `#9aa7bb` (`style.css:1154`) → **2.44:1**
  - `.status-badge.found` `#218653` on `#e3f5e9` (`style.css:639-641`) → **4.02:1**; `.status-badge.lost` `#bd4058` on `#fce8eb` (`style.css:634-636`) → **4.43:1**
  - `style.css:480-483`: `font-size: 9px;` on mobile stat labels (`@media (max-width: 650px)`)
  - `style.css:330, 1147, 1442, 1568`: `outline: none;` removes native keyboard focus ring; replacement glow `rgba(177, 201, 242, 0.25)` (`style.css:339, 1451`) is low-contrast and disappears in forced-colors/High Contrast mode.
- **Recommendation:** Darken `--text-muted` to `>=#526077` (`>6:1`), placeholders to `#64748b`, and status badges to `#166534` (found) / `#9f1239` (lost) on their light backgrounds; keep mobile stat labels `>=11px`; replace `outline: none` with `:focus-visible { outline: 2px solid #102a56; outline-offset: 2px; }`.

### `HE-09` — Error states clear login email, lack field-level highlights, leave stale upload errors, and offer no retry path on CSRF failure

- **Finding ID:** `HE-09`
- **Nielsen Heuristic:** `#9 Help Users Recognize, Diagnose, and Recover from Errors`
- **Screen / Route & `file:line`:** `/login`, `/report`, `/items/:id/edit`, error page — `controllers/authController.js:77-80`, `views/login.ejs:65-67`, `views/report.ejs:24, 118`, `public/js/script.js:17-20`, `middleware/csrf.js:46`, `views/error.ejs:9`
- **Severity:** **3** (Major usability problem)
- **Verbatim Evidence:**
  ```js
  // controllers/authController.js:79-80 (does not retain submitted email)
  const fail = (status, error) =>
      res.status(status).render('login', { title: 'Login', error, portal });
  ```
  ```js
  // middleware/csrf.js:46 (paired with views/error.ejs:9 which only links to "/" Back to Home)
  res.fail(403, 'Your form expired or was invalid. Please go back, refresh the page and try again.');
  ```
  Additionally, `views/report.ejs:24` groups all validation failures into a top-only alert box with zero per-field `aria-invalid`/`aria-describedby` attributes, `controllers/authController.js:99-102` shows no warning before the 5th failure triggers a 15-minute lockout (`429`), and `#image-error` persists on unrelated field errors (corroborated by their own `docs/testing/test-cases.md:148-150`: *"The image warning remained from the previous attempt."*).
- **Recommendation:** Pass sanitized `email` back to `views/login.ejs` on `400`/`401`/`403`/`429`; render field-level error messages linked via `aria-invalid="true"` and `aria-describedby`; warn users before lockout; clear stale `#image-error` when appropriate; and add a safe "Return to previous page" action on `views/error.ejs`.

### `HE-10` — Missing contextual guidance on claim timelines/pickup and hidden Student ID format hint

- **Finding ID:** `HE-10`
- **Nielsen Heuristic:** `#10 Help and Documentation`
- **Screen / Route & `file:line`:** `/portal`, `/register`, `/items/:id`, `/my-reports` — `views/portal.ejs:10-25`, `views/register.ejs:66-74`, `views/item-details.ejs:85-95`, `views/my-reports.ejs:63-72`
- **Severity:** **2** (Minor usability problem)
- **Verbatim Evidence:**
  ```ejs
  <!-- views/register.ejs:66-74 (example buried in hover-only title attribute) -->
  <input type="text" id="student_id" name="student_id" placeholder="Enter your student ID"
         value="<%= old.student_id || '' %>" minlength="3" maxlength="30"
         pattern="[A-Za-z0-9\-]+"
         title="Letters, numbers and hyphens only, for example 2021-00123" required>
  ```
  ```ejs
  <!-- views/item-details.ejs:85-88 -->
  <p class="detail-note">Claims on your report are verified by an administrator.</p>
  ```
- **Recommendation:** Move the Student ID format rule and example (`e.g. 2021-00123`) into visible helper text below `#student_id` (for mobile/touch and screen-reader users). Add a concise "How it works" / campus office location & hours note on `/portal`, pending-claim cards, and `/my-reports` so users know what happens next and where to claim approved items.
