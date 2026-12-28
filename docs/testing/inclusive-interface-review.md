# Week 13 Gender-Fair & Inclusive Interface Review — Project HANAP

- **Baseline commit audited:** `00a96be` (*Merge pull request #86 — pre-PR #87 baseline*)
- **Remediation recorded:** **PR `#87`** (merge commit **`b1ae0b2`**, commits `9162904` & `9f8bb1c`)
- **Review date:** `2026-12-28`
- **Verification on `9f8bb1c` / PR `#87` (`b1ae0b2`):** `axe-core` `4.14.1` `44 → 0` violations ([accessibility-audit.md](accessibility-audit.md)) and `66/66` automated tests ×2 consecutive runs ([test-run.txt](test-run.txt)).

---

## 1. Scope & Exact File Counts Audited

| Area | Count | Files Audited |
| --- | :---: | --- |
| `views/pages/*.ejs` | 20 | `403`, `adminAnalytics`, `adminAuditLogs`, `adminDashboard`, `adminReports`, `adminUsers`, `chat`, `claims`, `custodyHandover`, `dashboard`, `editReport`, `forgotPassword`, `guestClaim`, `landing`, `login`, `myReports`, `postDetail`, `register`, `reportItem`, `settings` |
| `views/partials/*.ejs` | 6 | `assistantWidget`, `catalogItems`, `dashboardFeedItems`, `message`, `navbar`, `themeSetup` |
| `views/pages/partials/*.ejs` | 3 | `message`, `navbar`, `themeSetup` (verified 1-line shims delegating to `views/partials/*`) |
| `public/js/*.js` (authored) | 3 | `assistant.js`, `main.js`, `photoUploadHelper.js` (*excluded vendored `lucide.min.js`*) |
| `lib/*.js` | 1 | `validation.js` |
| `controllers/*.js` | 4 | `assistantController.js`, `authController.js`, `homeController.js`, `itemController.js` |
| `middleware/*.js` | 4 | `auth.js`, `reportUpload.js`, `security.js` (scanned), `viewLocals.js` |
| `services/*.js` | 9 | Read `answerMatch.js`, `assistantPrompt.js`, `email.js`, `hanapFallback.js`, `mfa.js`; regex-scanned remaining services |
| `config/*.js` | 1+ | Read `roles.js`; regex-scanned `config/` |
| `db/schema.sql` | 1 | Full schema (502 lines, 12 tables) |
| `tests/setup/reset-test-db.js` | 1 | Full seed script (176 lines) |
| **Total EJS templates** | **29** | All inspected; plus automated checks for missing `alt`, placeholder-only inputs, gendered terms, and placeholder names |

*(Candidate wording/ARIA fixes were cross-checked against `tests/*.js` so changes would not break the `66/66` automated suite.)*

---

## 2. What Already Passes

- **Zero gendered language or salutations:** Automated + manual review found **0** instances of `he/she`, `his/her`, `him/her`, `s/he`, `Mr./Mrs./Ms./Miss/Sir/Ma'am`, `guys`, `manpower`, `mankind`, `chairman`, `himself/herself`, `freshman`, etc. across all 29 EJS templates, authored JS, validation, controllers, middleware, services, schema, and seed data.
- **Neutral, respectful forms of address:** Security handover logs and UI use `"Officer <full_name>"` (`custodyHandover.ejs:147`, `itemController.js:2147, 2222`).
- **No intrusive or unnecessary identity fields:** `db/schema.sql` contains **no** `gender`, `sex`, `salutation`, `civil_status`, `marital_status`, `dob`, `religion`, or `nationality` columns. Only `full_name`, `email`, `phone_number`, `student_id`, `department_id`, `role_id`, and `avatar_url`.
- **Inclusive single-field name storage & Unicode support:** `users.full_name` is a single `varchar(150)` column with `utf8mb4_unicode_ci` collation (`db/schema.sql:226, 239`). Neither `authController.js:847-909` nor `itemController.js:1591-1633` enforces ASCII-only regex or forces first/middle/last splits, so **`ñ`/`Ñ`, apostrophes (`O'Brien`), hyphens (`Santos-Reyes`), and mononyms** are all accepted and stored cleanly.
- **Apostrophe-friendly email validation & inclusive ID labeling:** `config/roles.js:13` allows apostrophes in email local parts, and `settings.ejs:273` uses `"Student / Faculty ID Number"` rather than student-only wording.
- **Unicode-safe challenge matching:** `services/answerMatch.js:41-48` uses `NFKC` normalization and `/[^\p{L}\p{N}\s]/gu`, preserving `ñ` and other Unicode letters.
- **Zero missing `alt` attributes across all 29 templates:** Every `<img>` has an `alt` attribute. Decorative icons (`google-g.svg`, `HANAP-AI-ICON.png`) correctly use `alt="" aria-hidden="true"`, and avatars include user names in `alt`.
- **No color-only status indicators:** Badges across `dashboard.ejs`, `claims.ejs`, `chat.ejs`, `adminDashboard.ejs`, `adminReports.ejs`, and `myReports.ejs` always pair color with explicit text labels (`Lost`, `Found`, `Pending`, `Approved`, `Rejected`, `Escalated`, `Returned`, `In Custody`, `Awaiting Receipt`), and password strength meters pair bars with text messages.
- **Good accessibility foundations elsewhere:** `hanapMessageOverlay` (`views/partials/message.ejs:361-364`) uses `role="dialog" aria-modal="true" aria-labelledby aria-describedby`; `assistantWidget.ejs` uses `aria-live="polite"`, `sr-only` label, `aria-expanded`, and `aria-controls`; `catalogItems` filters in `dashboard.ejs:69, 88, 99` already use `sr-only` labels; `landing.ejs:348` respects `prefers-reduced-motion: reduce`.
- **Respectful, clear empty states & AI guidance:** `claims.ejs`, `myReports.ejs`, `custodyHandover.ejs`, `catalogItems.ejs`, `dashboardFeedItems.ejs`, and `hanapFallback.js` all use calm, helpful, non-blaming copy.
- **Balanced invented test data:** `tests/setup/reset-test-db.js:116-123` uses all-invented, gender-balanced Filipino names (`Ana Reyes`, `Marco Villanueva`, `Liza Bautista`, `Carlo Mendoza`) plus role-generic admin/guest accounts.
- *(Minor note: `config/roles.js:81`, `postDetail.ejs:12`, and `custodyHandover.ejs:5` retain legacy internal role aliases `'parent'`, `'guardian'`, `'parent/guest'` mapped to `'guest'`. These are not shown in UI copy and serve backward compatibility.)*

---

## 3. Complete Findings Table (29 Items on Baseline `00a96be`)

| # | Location (`file:line`) | Category | Current Text / Field (`00a96be`) | Issue | Suggested Change | Status (`b1ae0b2`) |
| :---: | --- | --- | --- | --- | --- | :---: |
| 1 | `views/pages/settings.ejs:732-734` | Gendered / Role-Inclusive Language | `"Receive an email immediately when another student files a claim on an item you reported."` | Excludes staff and campus guests, who can also file claims. | `"Receive an email immediately when someone files a claim on an item you reported."` | **Fixed (`9162904`)** |
| 2 | `views/pages/adminAnalytics.ejs:98, 244` | Role-Inclusive Language | `"Decentralized Student Resolution"` / `"majority of student items"` | Narrows peer resolution to students only; staff also use P2P flow. | `"Decentralized Campus Resolution"` / `"majority of peer items"` | **Fixed (`9162904`)** |
| 3 | `views/partials/navbar.ejs:173` | Role-Inclusive Language | `"CSPC Account"` (shown under name for all roles) | Displayed even to external Campus Guests, who do not hold CSPC accounts. | `<%= user.role === 'guest' ? 'Guest Account' : 'CSPC Account' %>` | **Fixed (`9162904`)** |
| 4 | `controllers/itemController.js:176-183` | Name / Filipino Character Support | `tokenizeMatchText()` uses `.replace(/[^a-z0-9\s]/g, ' ')` | ASCII-only regex strips Filipino letters (`ñ`/`Ñ`) and diacritics during report-to-report match preview (e.g., `Peñaranda`, `Niño`). Contrast with `services/answerMatch.js:41-48`. | `.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ')` | **Fixed (`9162904`)** |
| 5 | `views/pages/settings.ejs:544` | Plain Language / Jargon | `"Full CRUD configuration for all your submitted lost and found item reports."` | Developer jargon ("CRUD") is inaccessible to first-year students and non-technical staff. | `"View, edit, update status, or delete your lost and found reports."` | **Fixed (`9162904`)** |
| 6 | `views/pages/settings.ejs:526-527` | Plain Language / Formatting | ``"Automatically hide personal phone numbers (`09**-***-**09`) in claim chats until verified."`` | Raw Markdown backticks rendered literally in UI text. | Remove backticks or wrap in `<code>09**-***-**09</code>`. | **Fixed (`9162904`)** |
| 7 | `views/pages/login.ejs:395, 816` | Plain Language | `"Didn't receive the code? Resend authentication"` | Awkward phrasing; users expect "code" / "verification code". | `"Didn't receive the code? Resend verification code"` | **Fixed (`9162904`)** |
| 8 | `views/pages/adminDashboard.ejs:138` | Plain Language | `"Frozen Dispute"` | Cryptic jargon on KPI tile. | `"Disputed Claims"` | **Fixed (`9162904`)** |
| 9 | `views/pages/adminDashboard.ejs:241` | Plain Language / A11y | `<span>Handover -&gt;</span>` | ASCII arrow `->` read aloud literally by screen readers. | `<span>Open Handover</span>` with an `aria-hidden="true"` icon arrow. | **Fixed (`9162904`)** |
| 10 | `views/pages/postDetail.ejs:931` | Inclusive Tone | `"Verification Constraint: Your answer scored X%. A match score of at least 75% is required before submitting your claim. Please specify identifying details."` | Stiff, error-like framing ("Verification Constraint"). | `"Your answer scored X%. At least 75% is needed to submit a claim — try adding more identifying details."` | **Fixed (`9162904`)** |
| 11 | `views/pages/settings.ejs:940` | Inclusive Tone | `"Password rejected. Use at least 8 characters..."` | Slightly blaming ("rejected"). | `"Please use at least 8 characters with an uppercase letter, a lowercase letter, a number, and a special character."` | **Fixed (`9162904`)** |
| 12 | `views/pages/adminDashboard.ejs:197`, `adminReports.ejs:245`, `myReports.ejs:93`, `settings.ejs:589, 677` | Plain Language / Raw Enum | `<%= item.status %>` / `<%= r.status %>` | Renders database enum `pending_review` literally with an underscore. | Map `pending_review` → `"Pending Review"`. | **Fixed (`9162904`)** |
| 13 | `controllers/itemController.js:1243, 1296` | Plain Language / Raw Enum | `` `Claim has been updated: ${action}.` `` / `` `Item marked as ${newStatus}.` `` | Exposes raw enum strings (`pending_review`, etc.) in flash messages. | Use a friendly label lookup map (`pending_review` → `pending review`). | Optional future |
| 14 | `views/pages/adminAnalytics.ejs:70-72` | Plain Language / Jargon | `"Operational Efficiency Ledger"` / `"decentralized Peer-to-Peer claim resolution versus centralized Campus Security Vault custody operations."` | Overly dense corporate/technical copy for campus staff. | Shorten to plain phrasing comparing peer-to-peer meetups and Security Desk handovers. | Optional future |
| 15 | `views/pages/reportItem.ejs:90` | Plain Language | `"Describe your missing belonging accurately to facilitate campus matching and security identification."` | Slightly formal/bureaucratic wording. | `"Describe your lost item so campus matching and security can help identify it."` | Optional future |
| 16 | `views/pages/settings.ejs:736, 753, 770` | Accessibility / Labels | `<input type="checkbox" name="notify_claims" />` (and `notify_chat`, `notify_broadcasts`) | Checkboxes not wrapped in `<label>` and lack `id`/`for`/`aria-label`. | Add `id` + `<label for="...">`. | **Fixed (`9162904`)** |
| 17 | `views/pages/adminUsers.ejs:88, 165, 205, 216-242, 186, 190` | Accessibility / Labels | `#user-search-input`, row `<select name="new_role">`, Add User modal `<label>`s & close `<button>`, `#userPrevBtn`/`#userNextBtn` | Multiple missing programmatic labels in admin directory. | Add `aria-label` / `<label for=...>` wiring across all listed controls. | **Fixed (`9162904`)** |
| 18 | `views/pages/adminAuditLogs.ejs:73-78` | Accessibility / Labels | `<input id="auditSearchInput" placeholder="Filter by officer, action, or IP..." />` | Placeholder-only input; no `<label>` or `aria-label`. | Add `<label for="auditSearchInput" class="sr-only">Filter audit logs</label>`. | **Fixed (`9162904`)** |
| 19 | `views/pages/dashboard.ejs:579, 584, 593` | Accessibility / Labels | `#dashboardFeedSearch`, `#dashboardFeedTypeFilter`, `#dashboardFeedCategoryFilter` | No `<label>` / `sr-only` / `aria-label` on authenticated dashboard feed filters. | Mirror Catalog's `<label class="sr-only">` pattern. | **Fixed (`9162904`)** |
| 20 | `views/pages/adminDashboard.ejs:345-352` | Accessibility / Labels | `item_name`, `category`, `location_found_lost`, `description` | Placeholder-only inputs inside Log Found Item form. | Add `sr-only` `<label>`s for all four fields. | **Fixed (`9162904`)** |
| 21 | `views/pages/chat.ejs:305-313` | Accessibility / Labels | `<input id="messageInput" placeholder="Type a message..." />` | Placeholder-only message composer input. | Add `<label for="messageInput" class="sr-only">Message</label>`. | **Fixed (`9162904`)** |
| 22 | `views/pages/reportItem.ejs:255-265, 856-866` & `views/pages/editReport.ejs:276-297, 441-462` | Accessibility / Labels | `secret_challenges[]` and `secret_answers[]` inputs | Placeholder-only; `"Question 1"` is a `<span>`, not a `<label for=...>`. | Add `aria-label="Ownership question N"` / `"Private answer for question N"`. | **Fixed (`9162904`)** |
| 23 | `views/pages/postDetail.ejs:532` | Accessibility / Live Region | `<div id="constraintAlert" class="hidden ...">` | Dynamic validation error container lacks `role="alert"`. | Add `role="alert"`. | **Fixed (`9162904`)** |
| 24 | `views/pages/postDetail.ejs:298` | Accessibility / Dynamic ARIA | `aria-label="Ownership match progression score"` | Static label omits the actual percentage and does not update in JS `updateGauge()`. | Include live score (`aria-label="Ownership match score: X%"`) and update in `updateGauge()`. | **Fixed (`9162904`)** |
| 25 | `views/pages/myReports.ejs:138`, `settings.ejs:625`, `chat.ejs:64`, `postDetail.ejs:167` | Accessibility / Icon Buttons | Icon-only buttons/links with `title="..."` only | Missing `aria-label` (some screen readers ignore `title` on buttons/links). | Add matching `aria-label` attributes. | **Partial (`9162904`)** — `myReports`, `settings`, `chat` fixed; `postDetail.ejs:167` optional future |
| 26 | `views/pages/adminDashboard.ejs:155-172`, `adminReports.ejs:116-126`, `reportItem.ejs:71-82`, `forgotPassword.ejs:260-275`, `settings.ejs:132-194` | Accessibility / ARIA Roles | Tab controls | Missing `role="tab"` and/or `role="tablist"` / `aria-selected` sync. | Add `role="tab"` and keep `aria-selected` updated on tab switch. | **Partial (`9162904`)** — `adminDashboard`, `reportItem`, `forgotPassword` fixed; `adminReports`, `settings` optional future |
| 27 | `views/pages/adminUsers.ejs:201`, `custodyHandover.ejs:187` | Accessibility / Dialogs | `#addUserModal`, `#rejectModal` | Custom modal overlays lack `role="dialog" aria-modal="true" aria-labelledby="..."`. | Add standard dialog attributes (matching `hanapMessageOverlay`). | Optional future |
| 28 | `views/pages/register.ejs:242, 256, 417` & `views/pages/adminUsers.ejs:217, 222` | Representative Sample Data | `"Juan Dela Cruz"`, `"juan@my.cspc.edu.ph"`, `"j.delacruz@cspc.edu.ph"` | Single default male-coded Filipino name repeated across all name/email placeholders. | Diversify placeholders (`"e.g. Maria Peña-Santos"`, `name@my.cspc.edu.ph`, `name@cspc.edu.ph`). | **Fixed (`9162904`)** |
| 29 | `tests/setup/reset-test-db.js:116-123` | Representative Test Data | Seeded users: `Ana Reyes`, `Marco Villanueva`, `Liza Bautista`, `Admin Officer`, `Guest Visitor`, `Carlo Mendoza` | Good gender balance (2F / 2M / 2 role-generic), all invented — no `ñ`/hyphen/apostrophe/mononym fixture. | Optional future enhancement when adding new tests (existing `66/66` fixtures intentionally preserved). | Optional future |

---

## 4. Changes Applied & Recorded (PR `#87` `b1ae0b2`)

| Group | Implemented in PR `#87` (`9162904` & `9f8bb1c`) | Remaining Optional Future Items |
| --- | --- | --- |
| **Role- & gender-inclusive copy** | `settings.ejs` (`"another student"` → `"someone"`), `adminAnalytics.ejs` (`"Decentralized Campus Resolution"`, `"majority of peer items"`), `navbar.ejs` (`user.role === 'guest' ? 'Guest Account' : 'CSPC Account'`) — **#1, #2, #3** | Legacy internal role aliases `'parent'`/`'guardian'` kept for backward compatibility (not shown in UI). |
| **Plain language & supportive tone** | `settings.ejs` (removed `"CRUD"`, replaced raw backticks with `<code>09**-***-**09</code>`, softened `"Password rejected."`), `login.ejs` (`"Resend verification code"` in HTML & JS), `adminDashboard.ejs` (`"Disputed Claims"`, `"Open Handover"` + `aria-hidden` icon arrow), `postDetail.ejs` (dropped `"Verification Constraint:"`), `adminDashboard`/`adminReports`/`myReports`/`settings` (`pending_review` → `"Pending Review"`) — **#5–#12** | Flash message enum map in `controllers/itemController.js:1243, 1296` (**#13**), `adminAnalytics.ejs:70-72` (**#14**), `reportItem.ejs:90` (**#15**). |
| **Missing labels, live regions & ARIA** | `settings.ejs` notification checkboxes (**#16**), `adminUsers.ejs` search/role/pagination/modal close/form labels (**#17**), `adminAuditLogs.ejs` `#auditSearchInput` (**#18**), `dashboard.ejs` feed search/type/category (**#19**), `adminDashboard.ejs` Log Found Item 4 fields (**#20**), `chat.ejs` `#messageInput` (**#21**), `reportItem.ejs` & `editReport.ejs` `secret_challenges[]`/`secret_answers[]` (**#22**), `postDetail.ejs` `role="alert"` on `#constraintAlert` (**#23**) & live `#matchGauge` `aria-label` (**#24**), icon-only `aria-label`s on `myReports.ejs`, `settings.ejs`, `chat.ejs` (**#25 partial**), `role="tab"`/`aria-selected` on `adminDashboard.ejs`, `reportItem.ejs`, `forgotPassword.ejs` (**#26 partial**); plus `9f8bb1c` `sr-only` names replacing `aria-label` overrides on `#lens-trigger` and `#notificationBellLink`. | `postDetail.ejs:167` icon-only `aria-label` (**#25**), `adminReports.ejs` & `settings.ejs` tab roles (**#26**), `#addUserModal` & `#rejectModal` `role="dialog"` (**#27**), `"Skip to main content"` link. |
| **Unicode / Filipino names & sample data** | `controllers/itemController.js:176-183` `tokenizeMatchText()` now uses `.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ')` (**#4**); `register.ejs` & `adminUsers.ejs` diversified placeholders to `"e.g. Maria Peña-Santos"`, `name@my.cspc.edu.ph`, `name@cspc.edu.ph` (**#28**). | Optional future `ñ`/hyphen seed user in `tests/setup/reset-test-db.js` when adding new tests (**#29**). |
