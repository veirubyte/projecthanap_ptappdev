# Step 12 — 15-Minute Walkthrough Script: Item Reports

## 1. Overview (2 minutes)

This walkthrough examines how Project HANAP manages item reports, covering form rendering, report submission, listing, editing, status updates, and deletion.

- **Route file:** `routes/itemRoutes.js`
- **Controller:** `controllers/itemController.js`
- **Model:** `models/itemReportModel.js`
- **Views:** `views/pages/reportItem.ejs`, `views/pages/myReports.ejs`, `views/pages/editReport.ejs`, and `views/pages/dashboard.ejs`

**Request Flow:**  
`app.js` mounts `itemRoutes.js`. When a request arrives, route middleware checks authentication and role access before passing control to the controller. The controller validates inputs, enforces authorization, and calls the model to execute parameterized SQL queries. Finally, the controller renders an EJS view or redirects the user.

The following seven routes are covered in this walkthrough:
- `GET /items/new`
- `POST /items/report`
- `GET /my-reports`
- `POST /items/:id/status`
- `GET /items/:id/edit`
- `POST /items/:id/edit`
- `POST /items/:id/delete`

---

## 2. Route-by-Route Trace (5 minutes)

### `GET /items/new`
- **Middleware:** `requireNonAdminAuth`
- **Purpose:** Renders the form for submitting a lost or found item report.
- **Inputs:** Optional query parameter `type=lost|found`. Guest users are restricted from opening `type=found`.
- **Process:** `controller.showNewReportForm` sets the initial report type and renders `reportItem.ejs`.
- **Response:** Displays the form, or redirects the user if guest restrictions or query validation apply.

### `POST /items/report`
- **Middleware:** `requireNonAdminAuth`
- **Inputs:** `_csrf`, `report_type`, `item_name`, `category`, `location_found_lost`, `description`, and optional custody, verification, and image upload fields.
- **Process:** `createItemReport` applies guest and type guards, trims text inputs, executes shared validation, stores the report and linked images, and checks for duplicates.
- **Response:** Returns **`303` See Other** redirecting to `/dashboard?msg=...` on success (PRG, PR `#71` / `3fb73b2`). Invalid input (such as blank `item_name`) returns exact **`422`**, renders `reportItem.ejs` with `"Please fill in all required fields."` and retained safe `draft` values (no `secret_answer`), unlinks uploaded files, and inserts zero rows.

### `GET /my-reports`
- **Middleware:** `requireNonAdminAuth`
- **Process:** `listMyReports` retrieves `req.session.user.id`, calls `itemReportModel.listMyReports([user.id], [])`, and renders `myReports.ejs`.
- **Response:** Displays only the reports owned by the current user, or handles errors through the controller's redirect behavior.

### `POST /items/:id/status`
- **Middleware:** `requireAuth`
- **Inputs:** Route parameter `id`, `_csrf`, and status or cancellation fields from the form.
- **Process:** The controller loads the report, verifies authorization and valid status transitions, and updates the record through the model.
- **Response:** Redirects to the relevant report, dashboard, or list page with a success or error message.

### `GET /items/:id/edit`
- **Middleware:** `requireAuth`
- **Process:** Loads the report by `id`. Non-admin users must own the report to access this page.
- **Response:** Renders `editReport.ejs` for authorized owners and administrators, or redirects with an unauthorized or error message.

### `POST /items/:id/edit`
- **Middleware:** `requireAuth`
- **Inputs:** Route parameter `id`, `_csrf`, editable report fields, and optional image removal or upload fields.
- **Process:** Reloads the report, re-verifies ownership, validates editable fields, and updates the report and related image records.
- **Response:** Redirects to the detail page, `/my-reports`, or the admin route with a success or error message.

### `POST /items/:id/delete`
- **Middleware:** `requireAuth`
- **Inputs:** Route parameter `id` and `_csrf`.
- **Process:** Loads the report, denies access to non-owners and non-admins, collects associated image paths, and deletes the report.
- **Response:** Redirects to `/my-reports` or `/admin/reports` with a success or error message.

> **Note:** `routes/itemRoutes.js` uses `requireNonAdminAuth` for student, staff, and guest pages, and `requireAuth` for report management routes. Administrative routes elsewhere in the same file use `requireAdmin`.

---

## 3. Model & Database Queries (5 minutes)

Key database operations in `models/itemReportModel.js`:

- **`createItemReport(params, imagePaths)`**  
  Begins a transaction, executes `INSERT INTO item_reports (...) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`, inserts linked records into `item_report_images`, commits on success, rolls back on error, and always releases the connection.
- **`listMyReports([user.id])`**  
  Executes `SELECT ... FROM item_reports r WHERE r.user_id = ? ORDER BY r.date_reported DESC`, scoping results directly to the logged-in user in SQL.
- **`showEditItemForm([itemId])` and update methods**  
  Select and update report fields using parameterized `?` placeholders. For non-admin users, the controller also enforces `item.user_id !== user.id`.
- **`deleteItemReport([itemId])`**  
  Retrieves report details by item ID prior to deletion.
- **`deleteItemReportQuery2([itemId])`**  
  Uses a transaction to delete linked rows from `item_report_images` followed by the record in `item_reports`, rolling back on failure and releasing the connection.
- **`showItemReportImages([itemId])`**  
  Loads linked image records for file cleanup and management.

**Security Note:**  
Parameterized `?` placeholders separate SQL syntax from user-supplied values to prevent SQL injection. In this module, record ownership for editing and deletion is enforced at the controller layer (`item.user_id === req.session.user.id` for non-admins), while model lookups query by report ID.

**Error Handling:**  
Model transaction methods roll back changes and rethrow database errors. Controllers catch those errors and redirect with encoded, user-friendly messages so technical database details are not exposed.

---

## 4. Security & Testing Links (3 minutes)

- **Validation & upload helper tests (`tests/validation.test.js` — 27 tests; `tests/photoUpload.test.js` — 2 tests):** Verify `validateItemReport` (required fields, enum, trimming, `ñ`/`O'Brien`, non-string/null/array types, paired/max-5/500-char challenge), `validateClaim` (`0`/`1`/`500`/`501` boundaries, lost-report error, trimming), `services/answerMatch.js` (`1`/`4`/`5` `hanap-scrypt-v1` lengths `113`/`465`/`581`, 75% thresholds, NFC/NFD `ñ`, legacy fallback, zero secret logging), and `photoUploadHelper` (`DEF-001`, 2 tests).
- **Route tests (`tests/routes.test.js` — 37 tests on `main` `b1ae0b2` / `9f8bb1c`):** Verify `/health` (`200`), 5 seeded logins (`TC-004`), `/dashboard` (`TC-018`), `/admin/dashboard` (`TC-084` `403`, `TC-066` `200`), `POST /items/report` (`TC-028` `303`, `TC-030` `422`), `POST /items/:id/claim` (`M1` `422`), anonymous `GET /dashboard` (`TC-085` `302`), missing CSRF (`403` incl. `/login`), `TC-042`/`M2` private claim `101` & item `12` delete denial, `DEF-006`/`TC-103` ticket prefixes (`#G-107` vs `#S-108`), `DEF-014` sign-in feedback, `DEF-013` API JSON `404`, `H-13` latest claim message ordering, and all 7 `H-*` regressions (`H-01`–`H-06`, `H-11`).
- **Mutation M1 (`lib/validation.js:104`):** Changed `} else if (!proof) {` → `} else if (proof.length < 0) {`, causing **`4 failed | 62 passed (66)`** (`7.07s`, exit `1` — 3 unit tests in `tests/validation.test.js` + `M1 POST /items/:id/claim with empty proof returns exact 422 via shared validateClaim and inserts zero rows` in `tests/routes.test.js`).
- **Mutation M2 (`controllers/itemController.js:1006` at `3f5f52c`, line `1007` at `b1ae0b2`):** Disabled the claim-chat ownership guard (`if (false)`), causing **`1 failed | 65 passed (66)`** (`6.95s`, exit `1` — `TC-042/M2 unrelated student s3 is denied seeded private claim/chat 101 with zero marker leak`).
- **Mutation M3 (`routes/itemRoutes.js:101`):** Removed `requireAdmin` on `GET /admin/dashboard`, causing **`1 failed | 65 passed (66)`** (`6.74s`, exit `1` — `TC-084 signed-in student GET /admin/dashboard returns exact 403 with no admin data`).

> **Note on Mutation Targets & Current Suite:** Because this codebase does not use a `WHERE id = ? AND user_id = ?` SQL delete clause or a `requireRole(...)` helper, M2 and M3 targeted the equivalent controller claim-chat ownership guard and `requireAdmin` middleware. Mutations `M1`–`M3` executed against **`3f5f52c`** (guard logic untouched by PR `#87`); the current baseline double-run executed against **`9f8bb1c` (merged as PR `#87` `b1ae0b2`)**, passing **`3 test files passed, 66 tests passed`** (`docs/testing/test-run.txt`: Run 1 `7.29s`, Run 2 `7.37s`, exit `0`; Run 2 also in `docs/testing/vitest-output.log`).

---

## 5. Potential Review Questions

**1. Why does the module use both route middleware and controller checks?**  
Each layer handles a different responsibility. Middleware (`requireNonAdminAuth`, `requireAuth`, `requireAdmin`) verifies session state and role access before the controller runs. Controllers enforce record-specific rules that middleware cannot determine—such as checking `!isAdmin(user) && item.user_id !== user.id`, validating IDs, and checking report status.

**2. What occurs when an unauthenticated user requests `/items/new`?**  
`requireNonAdminAuth` blocks the request before `showNewReportForm` executes. Standard browser requests redirect to `/login?...` (with a `next` path where applicable). JSON or AJAX requests receive a `401` response containing `AUTH_REQUIRED`, the login URL, and a session-expired message.

**3. Why are `?` placeholders used in SQL queries?**  
`mysql2` transmits the SQL structure and parameter values separately, ensuring user input cannot alter the query structure. However, parameterization does not replace input validation or authorization; the application still checks numeric IDs, required fields, and record ownership.

**4. Who is authorized to edit or delete a report?**  
Only the report owner (`item.user_id === user.id`) or an administrator. Administrators bypass the ownership check, redirect to `/admin/reports`, and record an admin audit entry upon deletion. Non-owners are redirected to `/my-reports?error=Unauthorized.` without modifying any data.

**5. How are report images managed during creation and deletion?**  
Creation inserts both the `item_reports` row and associated `item_report_images` rows within a single database transaction. Deletion removes `item_report_images` first and then `item_reports` inside a transaction, while the controller deletes the image files from storage. Because filesystem removal and database deletion are not a single atomic operation, failure ordering requires careful review.

**6. What do the mutation tests demonstrate?**  
They confirm that the automated test suite detects removed security and validation controls (verified at `main` `3f5f52c`, 66-test suite; see `docs/testing/mutation-check.md`):
- **M1:** Changing `else if (!proof)` → `else if (proof.length < 0)` in `lib/validation.js:104` caused **`4 failed | 62 passed (66)`** (`7.07s` — 3 unit tests AND the `422` `POST /items/:id/claim` route test).
- **M2:** Changing `if (!userIsAdmin && !userIsClaimant && !userIsReporter)` → `if (false)` in `controllers/itemController.js:1006` caused **`1 failed | 65 passed (66)`** (`6.95s` — `TC-042/M2`).
- **M3:** Removing `requireAdmin` on `GET /admin/dashboard` in `routes/itemRoutes.js:101` caused **`1 failed | 65 passed (66)`** (`6.74s` — `TC-084`).

After restoring each mutation, the suite returned green **`66/66`** (`7.05s`, `6.77s`, `6.83s`, exit `0`). The current baseline double-run on **`9f8bb1c` (merged PR `#87` `b1ae0b2`)** also passed (**3 test files passed, 66 tests passed**; Run 1 `7.29s`, Run 2 `7.37s`, exit `0`; `docs/testing/test-run.txt`).
