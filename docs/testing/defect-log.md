# Part C — Defect Log

| ID | Cross-reference | Title | Severity | Priority | Status | Assigned |
|---|---|---|---|---|---|---|
| DEF-014 | H-07 / TC-095 | Sign-in errors disclosed institutional account existence | Major | P2 | Fixed in #81. Unknown institutional email and wrong password returned the same 401 alert. | Development Team |
| DEF-013 | H-12 / TC-100 | Unrelated JSON errors give match-check advice | Minor | P3 | Fixed in #82. Missing API routes use neutral JSON. Browser 404 pages remain HTML. | Development Team |
| DEF-012 | H-05 / TC-093 | Stale escalation can overwrite a newer claim decision | Major | P1 | Fixed (b934d5b) | Development Team |
| DEF-011 | H-03 / TC-091 | Logout changes the session through GET | Major | P1 | Fixed (abdffeb) | Development Team |
| DEF-010 | H-14 / TC-102 | Keyboard focus after closing the account menu or match dialog | Minor | P3 | Fixed in #83. Edge verified named controls, keyboard focus, Escape, modal tab cycling and disclosure state. | Development Team |
| DEF-009 | H-11 / TC-099 | Ownership challenge answers stored in readable form | Critical | P1 | Fixed (626ae2d) | Development Team |
| DEF-008 | H-04 / TC-092 | Handover updates can leave inconsistent records | Critical | P1 | Fixed (de418ae) | Development Team |
| DEF-007 | H-01 / TC-089 | Custody release accepted without verification | Critical | P1 | Fixed (ee7a400) | Development Team |
| DEF-006 | H-15 / TC-103 | Non-guest claimants assigned guest-style `G-` ticket prefix | Minor *(H-15: Trivial)* | P3 *(H-15: P4)* | **Fixed (`550875e`, PR `#75`)** — post-merge local retest `550875e` (`61/61`) + CDP screenshots | Development Team |
| DEF-005 | H-10 / TC-086, TC-098 *(distinct from H-03 / TC-091)* | User dropdown menu / logout marked failed (`F3.2-03`) | Minor | P3 | Fixed (abdffeb). Mouse, outside click, Enter, Space and Escape worked. Logout expired the cookie and protected dashboard access. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) | Development Team |
| DEF-004 | H-09 / TC-066, TC-097 | Admin navigation bar clips `Audit Logs` button | Minor | P3 | Fixed (90b312b). Audits fit at 390, 1024, 1280 and 1440 px. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) | Development Team |
| DEF-003 | H-08 / TC-033, TC-096 | Match-preview return clears report draft | Minor | P3 | Fixed (90b312b). Five draft fields and one photo restored. Report count stayed at 12. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) | Development Team |
| DEF-002 | H-06 / TC-063, TC-094 | Assistant shows CSRF error after session expires | Major | P2 | **Fixed (`eb69da6`, PR `#72`)** — post-merge local retest `550875e` (`61/61`) | Development Team |
| DEF-001 | H-02 / TC-031, TC-090 | Oversized photo upload interrupts submission and loses form data | Major | P2 *(H-02 triage: P1)* | Fixed in #80. Hosted HTTP 413 retained the title and focused the error. Local signed-in create and edit recovered on retry. | Development Team |

Records appear newest first by log ID. DEF-001 through DEF-006 retain the [original log](https://docs.google.com/spreadsheets/d/14PT0FMeLz5Ri9kBN1aQ8jOTzSkR2y6WiFH3ZRod9Bx0/edit?gid=2#gid=2) numbering. DEF-007 through DEF-012 document earlier findings from [triage](triage.md) and [test cases](test-cases.md). The original pull requests used H identifiers. SRS refers to the [approved specification](../REQUIREMENTS.md) and QA to the [workbook traceability list](https://docs.google.com/spreadsheets/d/14PT0FMeLz5Ri9kBN1aQ8jOTzSkR2y6WiFH3ZRod9Bx0/edit?gid=410245246#gid=410245246).

The [local regression log](test-run.txt) archived on 2026-12-28 records 61 of 61 Vitest tests passing on `550875e` against MariaDB 10.4.32. The operator was not recorded. Automated results apply only to the identified checks. New entries use the workbook's case tester and date where available. The original reviewer and exact execution build are unknown unless explicitly identified.

> **Evidence folder reconciliation (Option A applied):** PR #64 (`82e339b`) originally stored **70** screenshot files under plural `docs/evidences/`; Option A renamed it via `git mv` to Lab 1.1's required singular `docs/evidence/` (all 70 files preserved, zero deleted). Every link below points to an actual tracked file in `../evidence/` so there are **zero broken links**. See [test-cases.md](test-cases.md#evidence-directory-reconciliation) for details.

## DEF-014 — Different login errors disclosed institutional accounts

- **Found by** H-07 review of 90b312b. Janel and Mherl recorded TC-095 on 27 December 2026. The original observation conflicted with the controller.
- **Test case and requirement** TC-095, H-07, QA NFR-01 and SRS FR-02.
- **Environment** Isolated MariaDB on Windows, Node 24 and Supertest.

### Steps to reproduce

1. In the local fixture database, use separate sessions and fresh CSRF tokens for the two institutional logins in [TC-095](../../tests/routes.test.js).
2. Submit a wrong password for the seeded and absent addresses. Compare the status and alert, then request the dashboard in both sessions.

**Expected** Both attempts produce the same generic 401 response and leave the dashboard protected.

**Actual** The [original controller](https://github.com/veirubyte/projecthanap_ptappdev/blob/90b312b/controllers/authController.js) returned 404 and an account-specific message for the absent address. Wrong passwords returned 401.

- **Severity** Major. The response revealed whether an institutional address had an account.
- **Priority** P2. The 2.5-hour estimate exceeded the remaining 0.5 hour in the original plan.
- **Assigned** Development Team.
- **Status** Fixed in PR #81 (23b6247).
- **Retest** Passed on 0a68412, 28 December 2026. Both alerts matched and both dashboard requests redirected. [Run 1](../evidence/lab11-final-run1.txt).

## DEF-013 — Misleading JSON 404 message

- **Found by** Automated handler check on 28 December 2026, supplementing the H-12 review.
- **Test case and requirement** TC-100, QA NFR-04.
- **Build and environment** a929a84, Node.js 24.18.0 on Windows. The isolated Express fallback used mock requests and responses.

### Steps to reproduce

1. Load the final 404 handler from app.js, lines 216–235, without starting the server.
2. Invoke it with GET requests for /api/unknown-catalog, /api/unknown-claims and /api/unknown-dashboard. Set Accept to application/json.
3. Compare the returned status and error message for each request.

**Expected** Each request returns 404 with a general missing-resource message or one specific to the request.

**Actual** All three returned 404 with advice to restart the server or skip the match check. None of the requests concerned matching.

- **Severity** Minor. The status is correct but the advice misdirects users.
- **Priority** P3. Custody and data integrity fixes take priority.
- **Assigned** Development Team.
- **Status** Fixed in #82. Missing API routes use neutral JSON. Browser 404 pages remain HTML.
- **Evidence and retest** [Original failure](../evidence/TC-100-json-fallback.txt). Passed full HTTP dispatch on 0a68412. [Run 1](../evidence/lab11-final-run1.txt).

## DEF-012 — Stale escalation can overwrite a newer claim decision

- **ID:** DEF-012
- **Title:** Stale escalation can overwrite a newer claim decision
- **Found by:** Janel / Mherl, 2026-12-27 (case record)
- **Test case:** TC-093 (H-05)
- **Build:** `90b312b` (workbook review baseline)
- **Environment:** Original browser and OS unrecorded. Regression suite on local MariaDB 10.4.32.

### STEPS TO REPRODUCE

1. Open an eligible test claim in two sessions and record its current status.
2. Change its status in one session, then attempt escalation from the stale view. Check the claim, item, messages and audit history.

### ACTUAL

The worksheet records a successful single escalation. Its review of `90b312b` found that the update ignored the previously read status. A concurrent decision could be overwritten.

### EXPECTED

Reject stale updates and commit a valid escalation and related records together.

- **Severity:** Major — Incorrect claim state can send an item into the wrong custody workflow.
- **Priority:** P1 — included in the 16-hour fix window.
- **Traces to:** TC-093, H-05, SRS-FR-08, SRS-FR-10, SRS-NFR-04, QA-FR-09.
- **Evidence:** [H-05 regression output](test-run.txt), [route checks](../../tests/routes.test.js).
- **Assigned:** Development Team
- **Status:** Fixed (b934d5b)
- **Retest:** Passed on `550875e` (Vitest, archived 2026-12-28). PR #70 and the status schema change in PR #66 (`626ae2d`). The stale update was rejected and the approved → escalated → handover path preserved item state.
- **Regression fixtures:** Stale updates (`304`, `305`), rollback (`306`), approved → escalated → handover (`307`) and returned status parity (`308`).

## DEF-011 — Logout changes the session through GET

- **ID:** DEF-011
- **Title:** Logout changes the session through GET
- **Found by:** Janel / Mherl, 2026-12-27 (case record)
- **Test case:** TC-091 (H-03)
- **Build:** `90b312b` (workbook review baseline)
- **Environment:** Original browser and OS unrecorded. Regression suite on local MariaDB 10.4.32.

### STEPS TO REPRODUCE

1. Sign in with a test account and inspect the logout request in the browser Network panel.
2. Check the session after logout, then run the H-03 route regression in an isolated test database.

### ACTUAL

The tester observed a GET request that terminated the session. This is separate from the menu interaction in DEF-005.

### EXPECTED

GET returns 405 and a POST missing the CSRF token returns 403, both preserving the session. A valid POST ends the session.

- **Severity:** Major — An unintended request could sign a user out without confirmation.
- **Priority:** P1 — included in the 16-hour fix window.
- **Traces to:** TC-091, H-03, SRS-FR-03, QA-NFR-01.
- **Evidence:** [H-03 regression output](test-run.txt), [route checks](../../tests/routes.test.js).
- **Assigned:** Development Team
- **Status:** Fixed (abdffeb)
- **Retest:** Passed on `550875e` (Vitest, archived 2026-12-28). PR #69. All three request outcomes matched the expected session state.

## DEF-010 — Keyboard focus after closing the account menu or match dialog

- **ID:** DEF-010
- **Title:** Keyboard focus after closing the account menu or match dialog
- **Found by:** Reviewer and date unrecorded
- **Test case:** TC-102 (H-14)
- **Build:** `82e339b` (code review)
- **Environment:** Navigation and match dialog review. Local Edge CDP follow-up.

### STEPS TO REPRODUCE

1. Sign in as a student on the baseline build. Use Tab to reach `#userMenuBtn` and Enter to open the menu.
2. Press Escape from a menu item. Compare focus and open state with the report match dialog in `/items/new`.

### ACTUAL

The `82e339b` review found Escape handling on the match dialog but none on `#userMenuDropdown`. The original workbook entry recorded a keyboard pass dated 2026-12-29 without a build identifier. That entry cannot establish the baseline behavior.

### EXPECTED

Escape closes the active control and returns focus to its trigger. Keyboard users can identify the control and its expanded state.

- **Severity:** Minor — Mouse dismissal was available, but keyboard users could lose their place.
- **Priority:** P3 — full review deferred after higher-priority custody and security work.
- **Traces to:** TC-102, H-14, SRS-NFR-05, QA-NFR-06.
- **Evidence:** [Dropdown](../evidence/TC-102-student-keyboard-dropdown-escape.png), [Tab order](../evidence/TC-102a-Keyboard-Tab.jpg), [Match dialog](../evidence/TC-102b-Keyboard-match-dialog.jpg).
- **Assigned:** Development Team
- **Status** Fixed in #83. Edge verified named controls, keyboard focus, Escape, modal tab cycling and disclosure state.
- **Retest:** On 2026-12-28 at a929a84 the menu returned focus to its trigger. The match dialog closed but returned focus to BODY. See [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) and [menu checks](../evidence/TC-096-098-menu-photo-retest.txt). After PR #83 on 0a68412 the dialog returned focus to Submit & Match. [Edge keyboard check](../evidence/TC-102-keyboard-retest.txt). This covers keyboard and accessible roles only.

## DEF-009 — Ownership challenge answers stored in readable form

- **ID:** DEF-009
- **Title:** Ownership challenge answers stored in readable form
- **Found by:** Rendon, 2026-12-27 (case record)
- **Test case:** TC-099 (H-11)
- **Build:** `90b312b` (workbook review baseline)
- **Environment:** Original browser and OS unrecorded. Regression suite on local MariaDB 10.4.32.

### STEPS TO REPRODUCE

1. Create isolated reports with one, four and five synthetic ownership answers.
2. Inspect test storage and claim messages. Verify the saved answers using the normal claim flow.

### ACTUAL

The review found readable answers. The worksheet marks FAIL despite conflicting prose about protection. The original 500-character field could also truncate five encoded answers during migration.

### EXPECTED

Store complete one-way verification values and keep private answers out of proof text and chat.

- **Severity:** Critical — Disclosure of proof answers undermines ownership verification.
- **Priority:** P1 — included in the 16-hour fix window.
- **Traces to:** TC-099, H-11, SRS-FR-10, QA-NFR-02.
- **Evidence:** [H-11 regression output](test-run.txt), [route checks](../../tests/routes.test.js).
- **Assigned:** Development Team
- **Status:** Fixed (626ae2d)
- **Retest:** Passed on `550875e` (Vitest, archived 2026-12-28). PR #66. The TEXT column retained all one-, four- and five-answer fixtures. Tests covered normalization, the 75% threshold and legacy matching. Existing plaintext needs migration before claiming all stored data is protected.
- **Migration notes:** Five `hanap-scrypt-v1` hashes require 581 bytes, compared with 465 for four. The idempotent migration rejects corrupt hash values. Normalized hashed answers score 100 or 0 per question, preserving diacritics. Legacy plaintext retains fuzzy matching until migration.

## DEF-008 — Handover updates can leave inconsistent records

- **ID:** DEF-008
- **Title:** Handover updates can leave inconsistent records
- **Found by:** Rendon, 2026-12-27 (case record)
- **Test case:** TC-092 (H-04)
- **Build:** `90b312b` (workbook review baseline)
- **Environment:** Original browser and OS unrecorded. Regression suite on local MariaDB 10.4.32.

### STEPS TO REPRODUCE

1. Use an isolated pending handover and two admin sessions. Run the H-04 confirm/reject race in the route suite.
2. On a fresh fixture, run the audit-write failure case and compare all affected rows with their original values.

### ACTUAL

The worksheet marked the normal path PASS. Its review identified separate updates without a shared transaction. No manual race result was recorded.

### EXPECTED

One decision wins. A failed transaction leaves the claim, item, messages and audit history unchanged.

- **Severity:** Critical — Contradictory handover records could permit an incorrect release.
- **Priority:** P1 — included in the 16-hour fix window.
- **Traces to:** TC-092, H-04, SRS-FR-07, SRS-FR-08, SRS-FR-10, SRS-NFR-04, QA-NFR-03.
- **Evidence:** [H-04 regression output](test-run.txt), [route checks](../../tests/routes.test.js).
- **Assigned:** Development Team
- **Status:** Fixed (de418ae)
- **Retest:** Passed on `550875e` (Vitest, archived 2026-12-28). PR #68. One concurrent action won, and the forced audit failure rolled back the other writes.
- **Regression fixtures:** MariaDB confirm/reject race (`301`/`3010`) and rollback checks (`302`, `303`) use the `item_reports` → `claims` lock order.

## DEF-007 — Custody release accepted without verification

- **ID:** DEF-007
- **Title:** Custody release accepted without verification
- **Found by:** Rendon, 2026-12-27 (case record)
- **Test case:** TC-089 (H-01)
- **Build:** `90b312b` (workbook review baseline)
- **Environment:** Original browser and OS unrecorded. Regression suite on local MariaDB 10.4.32.

### STEPS TO REPRODUCE

1. Sign in as an admin and open a pending security desk handover for a test item.
2. Leave either verification box unchecked, then both. Submit each confirmation with a valid session and inspect the response and stored state.

### ACTUAL

The original screenshots show release allowed with unchecked boxes despite the worksheet PASS.

### EXPECTED

Return 422 without changes to the claim, item or audit trail when either check is missing.

- **Severity:** Critical — An unverified release could transfer property to the wrong person.
- **Priority:** P1 — included in the 16-hour fix window.
- **Traces to:** TC-089, H-01, SRS-FR-07, SRS-FR-08, SRS-FR-10, QA-NFR-03.
- **Evidence:** [Unchecked](../evidence/TC-089-admin-unchecked-boxes.png), [Release allowed](../evidence/TC-089-admin-release-allowed-defect.png), [H-01 regression output](test-run.txt), [route checks](../../tests/routes.test.js).
- **Assigned:** Development Team
- **Status:** Fixed (ee7a400)
- **Retest:** Passed on `550875e` (Vitest, archived 2026-12-28). PR #67. Missing either or both checks and missing custody receipt each returned 422 with zero writes. Structured ID evidence and peer-meetup intake remain separate [follow-ups](github-issue-drafts.md).

## DEF-006 — Non-guest claimant assigned guest-style ticket/case identifier

- **ID:** DEF-006
- **Title:** Non-guest claimants assigned guest-style `G-`-prefixed ticket/case identifiers in custody handover terminal
- **Found by:** Rendon, 2026-12-27 (DEF-006 worksheet row 7).
- **Test case:** TC-103 (`H-15`)
- **Build:** Not recorded (still present in `main` `90b312b` and PR #64 `82e339b` at `views/pages/custodyHandover.ejs` lines 70, 169, 222).
- **Environment:** Browser-based custody handover; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as an Admin test account (e.g., `admin1@my.cspc.edu.ph`).
2. Open a submitted claim/handover belonging to a non-guest claimant (screenshot shows dummy student `Ana Reyes`, `s1@my.cspc.edu.ph`, claim `#14`).
3. Inspect the ticket/case identifier displayed in the custody handover terminal header, queue card, and rejection modal.

### ACTUAL
The non-guest claimant displays `Ticket #G-14 • QA Dummy Student Test Notebook`, misleadingly applying the `G-` prefix reserved for guest claimants (`views/pages/custodyHandover.ejs` lines 70, 169, and 222 hardcode `Ticket #G-<%= ...id %>`).

### EXPECTED
The `G-` prefix is used exclusively for guest claimants (or replaced with a role-neutral identifier), while non-guest claimants receive a distinct role-appropriate prefix.

- **Severity:** Minor in `DEF-006` log (Trivial in `H-15` triage) — misrepresents claimant role without blocking handover or exposing data.
- **Priority:** P3 in `DEF-006` log (P4 in `H-15` triage) — resolved in PR `#75` (`fix/DEF-006-ticket-prefix`, merged `550875e`). Prefix helper `getHandoverTicketPrefix(role)` maps `guest`/`parent`/`guardian`/`parent/guest` → `G`, `student` → `S`, `staff` → `ST`, `admin`/`administrator` → `A`, fallback → `C` across detail header, reject modal, and queue row.
- **Traces to:** TC-103 (`H-15`); SRS-FR-07 (closest custody-tracking requirement in `docs/REQUIREMENTS.md`, which does not specify ticket prefixes). QA-FR-13.
- **Evidence (before):** [DEF-006-nonguest-g-prefix.png](../evidence/DEF-006-nonguest-g-prefix.png), [TC-103-admin-guest-terminal.png](../evidence/TC-103-admin-guest-terminal.png), [TC-103-admin-handover-queue-compare.png](../evidence/TC-103-admin-handover-queue-compare.png), [TC-103-guest-claim-guide-note.png](../evidence/TC-103-guest-claim-guide-note.png)
- **Evidence (after — PR `#75`):** [DEF-006-retest-fixed.png](../evidence/DEF-006-retest-fixed.png) (queue showing `Ticket #G-103`/`#G-107` vs `#S-102`/`#S-104`/`#S-105`/`#S-106`/`#S-108` side-by-side), [DEF-006-retest-student-terminal.png](../evidence/DEF-006-retest-student-terminal.png) (`Ticket #S-502 • Student Casio FX-991`, `Ana Reyes (student)`)
- **Assigned:** Development Team
- **Status:** **Fixed (`550875e`, PR `#75`)** — post-merge local Vitest retest `61/61` (`11.72s`, exit `0`, [test-run.txt](test-run.txt)).
- **Retest:** Passed (Vitest archived 2026-12-28, Edge operator and capture date unrecorded) — `/admin/handover` queue and detail views show `Ticket #G-` exclusively for guest claimants and `Ticket #S-` (never `#G-`) for student claimants (`1bae06c` Edge CDP + `550875e` Vitest `61/61`).

## DEF-005 — User Dropdown Menu / Logout failure (`F3.2-03`)

- **ID:** DEF-005
- **Title:** User Dropdown Menu / Logout marked as failed during initial QA
- **Found by:** Janel / Mherl, 2026-12-18 (per source sheet)
- **Test case:** TC-086 (`F3.2-03`); related UI/a11y items: `H-10` (`TC-098`) and `H-14` (`TC-102`). **Distinct from `H-03` (`TC-091`, `GET /logout` CSRF vulnerability).**
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded.
- **Environment:** Browser-based QA; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as a Student test account (local retest screenshot shows dummy student `Ana Reyes`, `s1@my.cspc.edu.ph`).
2. Click `#userMenuBtn` to open `#userMenuDropdown`.
3. Press `Escape` (keyboard check) or select `Logout`, then request `/dashboard`.

### ACTUAL
The initial 2026-12-18 QA sheet marked `F3.2-03` FAIL with no further symptom text. A subsequent PR #64 local screenshot ([DEF-005-student-user-dropdown.png](../evidence/DEF-005-student-user-dropdown.png)) shows the dropdown open with `Account Settings`, `Night Mode`, and `Logout`. Code inspection of baseline `82e339b` `views/partials/navbar.ejs` (lines 461–491) confirmed `#userMenuDropdown` lacked an `Escape` key handler (only `mobileNavDropdown` at line 533 handled `Escape`). Branch `fix/pr64-auth-upload-setup` (`bc9b2033`) adds a minimal `Escape` handler + focus restoration to `#userMenuBtn` (`role="menu"` / `aria-controls` / focus trapping remain deferred under `H-14`).

### EXPECTED
Clicking `#userMenuBtn` opens `#userMenuDropdown`, `Escape` closes it and returns focus to `#userMenuBtn`, selecting `Logout` submits CSRF-protected `POST /logout` (`302` to `/login`, session destroyed), and a subsequent `/dashboard` request redirects to `/login?auth_required=1`.

- **Severity:** Minor — assigned as supplied; `H-03` security fix is tracked separately as Major/P1.
- **Priority:** P3 (`H-10` deferred at P2) — fix keyboard/focus behavior in follow-up UI/a11y pass.
- **Traces to:** TC-086 (`F3.2-03`), TC-098 (`H-10`), TC-102 (`H-14`), SRS-FR-03. QA-FR-02, QA-NFR-05.
- **Evidence:** [DEF-005-student-user-dropdown.png](../evidence/DEF-005-student-user-dropdown.png), [TC-086-student-after-logout-dashboard.png](../evidence/TC-086-student-after-logout-dashboard.png), [TC-086a-Logout-to-login.jpg](../evidence/TC-086a-Logout-to-login.jpg), [TC-086b-Dashboard-after-logout.jpg](../evidence/TC-086b-Dashboard-after-logout.jpg)
- **Assigned:** Development Team
- **Status:** Fixed (abdffeb)
- **Retest:** Passed in automated Edge checks, 2026-12-28, a929a84. Mouse, outside click, Enter, Space and Escape worked. Logout expired the cookie and protected dashboard access. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) [Photo and menu](../evidence/TC-096-098-menu-photo-retest.txt) [Route log](../evidence/TC-031-086-route-retest.txt)

## DEF-004 — Admin `Audit Logs` navigation clipped

- **ID:** DEF-004
- **Title:** Admin navigation bar clips the `Audit Logs` button
- **Found by:** Rendon, 2026-12-18 (per source sheet)
- **Test case:** TC-066 (`F7.1-01`); cross-ref `H-09` (`TC-097`)
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded. Partial fix landed in PR #59 (`6b05c80`) and PR #60 (`main` `90b312b`).
- **Environment:** Browser-based Admin UI review; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as an Admin test account (screenshot shows `Admin Officer`).
2. Open `/admin/dashboard` at `1024px`, `1280px`, `1440px`, and mobile widths.
3. Inspect visibility and clickability of every admin nav item, including `Audit Logs`.

### ACTUAL
On the initial 2026-12-18 build, the `Audit Logs` button (referred to as "Audits" in the original sheet) was clipped behind horizontal overflow with a hidden scrollbar. After PR #59 (`6b05c80`) / PR #60 (`90b312b`), local screenshots [DEF-004-admin-nav-1024.png](../evidence/DEF-004-admin-nav-1024.png) and [DEF-004-admin-nav-1280.png](../evidence/DEF-004-admin-nav-1280.png) show `Audit Logs` fully visible at 1024px and 1280px; mobile viewport verification has not been recorded.

### EXPECTED
Every admin navigation label (including `Audit Logs`) and hit target is visible and operable without clipping at desktop, 1024px, and mobile viewports.

- **Severity:** Minor (H-09 triage: Major) — visual clipping at narrower widths.
- **Priority:** P3 (H-09 triage: P2, deferred for mobile check).
- **Traces to:** TC-066 (`F7.1-01`), TC-097 (`H-09`), SRS-FR-04, SRS-NFR-05. QA-FR-13, QA-NFR-05.
- **Evidence:** [DEF-004-admin-nav-1024.png](../evidence/DEF-004-admin-nav-1024.png), [DEF-004-admin-nav-1280.png](../evidence/DEF-004-admin-nav-1280.png), [TC-066-admin-dashboard-1440.png](../evidence/TC-066-admin-dashboard-1440.png)
- **Assigned:** Development Team
- **Status:** Fixed (90b312b)
- **Retest:** Passed in automated Edge checks, 2026-12-28, a929a84. Audits fit at 390, 1024, 1280 and 1440 px. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) [Mobile](../evidence/TC-066-retest-390.png)

## DEF-003 — Match-preview return clears report

- **ID:** DEF-003
- **Title:** Returning from a matched item loses the report draft
- **Found by:** Janel / Mherl, 2026-12-18 (per source sheet)
- **Test case:** TC-033 (`F4.2-01`); cross-ref `H-08` (`TC-096`)
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded. Fix merged in PR #60 (`main` `90b312b`, 2026-12-19).
- **Environment:** Browser-based report/match-preview flow; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as a Student test account (local retest screenshot shows dummy student `Marco Villanueva`).
2. Open `/items/new` and enter `Blue notebook`, category `Books & Documents`, location `Main Library`, and description `Blue cover; O'Brien label`.
3. Run match preview, open a matched item from `#reportMatchOverlay`, then click **Back to High Match Items** / close.

### ACTUAL
On the initial build, returning redirected to `/items/new` and cleared previously entered fields. A PR #64 local retest screenshot ([DEF-003-retest-after-back.png](../evidence/DEF-003-retest-after-back.png)) shows the match-check overlay restored (`Blue Hydroflask`, `95% match`) after returning. The database retest below covers the saved fields and selected photo.

### EXPECTED
Returning restores the match list and all entered report text values (and warns clearly if browser security requires reselecting local file inputs) without submitting or duplicating the report.

- **Severity:** Minor (H-08 triage: Major) — user loses unsaved input on navigation.
- **Priority:** P3 (H-08 triage: P2, originally deferred for DB retest).
- **Traces to:** TC-033 (`F4.2-01`), TC-096 (`H-08`), SRS-FR-06. QA-FR-07, QA-NFR-05.
- **Evidence:** [DEF-003-retest-after-back.png](../evidence/DEF-003-retest-after-back.png), [TC-033-student-match-preview.png](../evidence/TC-033-student-match-preview.png), [TC-033-No-high-matches.jpg](../evidence/TC-033-No-high-matches.jpg)
- **Assigned:** Development Team
- **Status:** Fixed (90b312b)
- **Retest:** Passed in automated Edge checks, 2026-12-28, a929a84. Five draft fields and one photo restored. Report count stayed at 12. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) [Photo and menu](../evidence/TC-096-098-menu-photo-retest.txt)

## DEF-002 — Assistant CSRF error on expired session

- **ID:** DEF-002
- **Title:** AI Assistant displays a raw CSRF error after session expiry
- **Found by:** Janel / Mherl, 2026-12-18 (per source sheet)
- **Test case:** TC-063 (`F3.3-04`); cross-ref **`H-06` (`TC-094`)**
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded. Partial fix in `main` `90b312b` (PR #60, 2026-12-19); broadened fix in split PR `fix/DEF-002-assistant-auth-expiry`.
- **Environment:** Browser-based signed-in AI Assistant; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as a Student test account (local retest screenshot shows dummy student `Ana Reyes`, `s1@my.cspc.edu.ph`) and open the HANAP AI Assistant.
2. Expire the session by logging out in another tab/browser action.
3. Submit a valid help prompt (`Hello after my session expired` or `How do I report a lost item?`).

### ACTUAL
On the initial build, the assistant returned `Invalid or missing CSRF token.` On `main` `90b312b`, `/api/assistant/chat` returned `401 AUTH_REQUIRED` only if a CSRF token was attached ([DEF-002-expired-assistant-retest.png](../evidence/DEF-002-expired-assistant-retest.png) shows `"Your session has expired. Please sign in to use the HANAP assistant."` with a single `Sign In` button). PR #64 (`82e339b`) widens the guard to both `/api/assistant/chat` and `/assistant/chat` regardless of whether a token is supplied (note copy difference in `app.js`: `"Please sign in to use the HANAP assistant."`).

### EXPECTED
Both `/api/assistant/chat` and `/assistant/chat` return HTTP `401` JSON with `code: "AUTH_REQUIRED"` and `loginUrl: "/login?auth_required=1"` whenever the session is expired, while still enforcing CSRF for authenticated requests. The widget renders one friendly Sign In prompt and button with zero raw CSRF text.

- **Severity:** Major — breaks session-expiry recovery in the assistant.
- **Priority:** P2 — fix this sprint (included in 16.0 h triage window as `H-06`).
- **Traces to:** TC-063 (`F3.3-04`), TC-094 (`H-06`). Not specified in current `docs/REQUIREMENTS.md` (no `FR-12` exists in `docs/REQUIREMENTS.md`). QA-FR-12.
- **Evidence:** [DEF-002-expired-assistant-retest.png](../evidence/DEF-002-expired-assistant-retest.png), [TC-063-student-assistant-help.png](../evidence/TC-063-student-assistant-help.png), [TC-063-Guest-report-help.jpg](../evidence/TC-063-Guest-report-help.jpg)
- **Assigned:** Development Team
- **Status:** **Fixed (`eb69da6`, PR `#72`)** — post-merge local Vitest retest at `550875e` (`61/61`, `11.72s`, exit `0`; [test-run.txt](test-run.txt)) + Edge CDP verified (`"Please sign in to use the HANAP assistant."`, single `Sign In` button, zero raw CSRF copy).
- **Retest:** Vitest passed on `550875e` (archived 2026-12-28) for the expired assistant request, HTTP 401, login URL and no external AI call. The widget capture is separate visual evidence.

## DEF-001 — Oversized photo upload loses form

- **ID:** DEF-001
- **Title:** Oversized photo upload interrupts report submission and loses form data
- **Found by:** Janel / Mherl, 2026-12-18 (per source sheet)
- **Test case:** TC-031 (`F4.1-03`); cross-ref **`H-02` (`TC-090`)**
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded.
- **Environment:** Chrome on Windows 11 (DEF-001 worksheet row 2). Browser version and deployment target unrecorded. The observed HTTP `413 FUNCTION_PAYLOAD_TOO_LARGE` is consistent with an upstream platform/proxy body limit (e.g., Vercel) intercepting the request before Express/Multer runs.

### STEPS TO REPRODUCE
1. Sign in as a Student test account.
2. Open `/items/new` and fill in `Blue notebook`, `Books & Documents`, `Main Library`, `Blue cover; O'Brien label`.
3. Attach a photo larger than 5 MB (5,242,881 bytes) and submit.

### ACTUAL
On the deployed platform, oversized uploads triggered HTTP `413 FUNCTION_PAYLOAD_TOO_LARGE`, dropping unsaved form fields. Locally on Express/Multer ([DEF-001-local-oversized-server-retest.png](../evidence/DEF-001-local-oversized-server-retest.png)), the server caught `LIMIT_FILE_SIZE` and displayed `"Action Could Not Be Completed — Each photo must be 5 MB or smaller."`. PR #64 (`82e339b`) also added safe draft preservation in `middleware/reportUpload.js` and draft rendering in `views/pages/reportItem.ejs`.

### EXPECTED
Uploads over 5 MB are rejected with a clear size-limit message, previously entered safe draft fields remain populated (without leaking secret answers), partial temp uploads are deleted, and zero DB report rows are inserted. On deployed staging, upstream payload-limit handling avoids unexpected form loss.

- **Severity:** Major — submission fails and unsaved form input is lost when bypassing client checks or hitting upstream `413`.
- **Priority:** **P2 in `DEF-001` manual log; P1 in `H-02` engineering triage.** Reconciled explanation in [triage.md](triage.md): `P2` reflects the browser client-side compression/`> 5 MB` workaround; `P1` reflects the direct-POST / upstream `413` failure path inside the 16.0 h fix window.
- **Traces to:** TC-031 (`F4.1-03`), TC-090 (`H-02`), SRS-FR-05, SRS-FR-07 (closest upload/intake reqs), SRS-NFR-03. QA-FR-07.
- **Evidence:** [DEF-001-local-oversized-server-retest.png](../evidence/DEF-001-local-oversized-server-retest.png), [TC-031-student-oversized-5mb.png](../evidence/TC-031-student-oversized-5mb.png), [TC-031-student-unsupported-file.png](../evidence/TC-031-student-unsupported-file.png), [TC-031-Unsupported-file.jpg](../evidence/TC-031-Unsupported-file.jpg)
- **Assigned:** Development Team
- **Status** Fixed in #80. Hosted HTTP 413 retained the title and focused the error. Local signed-in create and edit recovered on retry.
- **Retest:** Vitest passed locally on `550875e` (archived 2026-12-28) for clean oversized-file rejection, zero inserts and temporary file cleanup. The [five local route checks](../evidence/TC-031-086-route-retest.txt) passed on a929a84. On 0a68412 an anonymous test form used the deployed helper against a real 413. Signed-in workflows used a controlled local proxy. [Hosted 413](../evidence/TC-090-hosted.txt) and [Local create and edit](../evidence/TC-031-090-upload-retest.txt).

## Defect counts

| Measure | Count |
|---|---:|
| Total | 14 |
| Fixed | 14 |
| Open | 0 |
| Deferred | 0 |
| Critical | 3 |
| Major | 5 |
| Minor | 6 |
| Trivial | 0 |
| P1 | 5 |
| P2 | 3 |
| P3 | 6 |
| P4 | 0 |

Counts use the manual defect ratings. Engineering triage raised DEF-001 to P1 because the initial upload failure lost draft data. H-13 was a performance investigation. The baseline met the measured target, so it has no additional defect ID.
