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
- **Response:** Redirects to `/dashboard` on success. Invalid input or database errors redirect back to `/items/new` with an encoded `error` query parameter.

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

- **Validation tests (`tests/validation.test.js`):** Verify required fields, proof length boundaries, input trimming, special characters, and missing request bodies.
- **Route tests (`tests/routes.test.js`):** Verify login for seeded accounts, protected dashboard access, valid and invalid report submissions, anonymous access redirects, cross-account deletion refusal, and `/admin/dashboard` role refusal.
- **Mutation M1 (Validation):** Disabled the required-proof branch, causing **3 validation tests to fail**.
- **Mutation M2 (Ownership):** Disabled the delete ownership guard, causing **`TC-042 student cannot delete another user report` to fail**.
- **Mutation M3 (Role protection):** Bypassed `requireAdmin` on `/admin/dashboard`, causing **5 role-refusal tests to fail**.

> **Note on Mutation Targets:** Because this codebase does not use a `WHERE id = ? AND user_id = ?` SQL delete clause or a `requireRole(...)` helper, M2 and M3 targeted the equivalent controller ownership guard and `requireAdmin` middleware.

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
They confirm that the automated test suite detects removed security and validation controls:
- **M1:** Changing `else if (!proof)` to `else if (false)` caused empty-proof tests to fail (`3 failed / 27 passed`).
- **M2:** Changing `!isAdmin(user) && item.user_id !== user.id` to `if (false)` caused `TC-042` to fail (`1 failed / 29 passed`).
- **M3:** Replacing `requireAdmin` on `/admin/dashboard` with `(req, res, next) => next()` caused non-admin access checks including `TC-066` to fail (`5 failed / 25 passed`).

After restoring all three mutations, the standard test run passed with **2 test files passed and 30 tests passed**.

---

## 6. Notes for Future Improvement (No Changes Made)

- **Model-level ownership scoping:** Delete and edit queries currently look up records by report ID only; including `user_id` scoping in the model would make future call sites more consistent.
- **Stricter delete test assertions:** `TC-042` could assert the exact unauthorized status and redirect URL instead of allowing a broad range of responses.
- **Route file modularity:** `routes/itemRoutes.js` combines reports, claims, settings, and admin routes; separating these into focused routers would reduce coupling.
- **Consistent authorization responses:** Some controllers redirect on unauthorized access while others return `403` or `404`; standardizing this behavior is recommended.
- **Duplicated checks:** Repeated ownership checks across edit, delete, and status handlers could be consolidated into reusable middleware.
- **Image cleanup ordering:** The interaction between filesystem deletion and database rollback should be reviewed to prevent orphaned records or missing files.
- **Schema and configuration sync:** Differences across app-level database, role implementations, and migrations should be tracked explicitly during deployment.