# Part D — Triage, Fix, Retest

**Project:** Project HANAP — Campus Lost & Found System
**Course:** CCIT 106 — Final Laboratory 1.1, Part D

## Step 9 — Campus Document Request System

Three members share 16 hours before the showcase. Security and data integrity come first, followed by the staff queue's two-second requirement and accessible navigation. The 15 estimates in the handout total **27.75 hours**. Eleven fixes use **15.75 hours**, leaving **0.25 hours** for checks. The smallest remaining fix needs two hours.

| Rank | ID | Defect and location | Severity | Priority | Hours | Running hours | Decision |
|---:|---|---|---|---|---:|---:|---|
| 1 | H-01 | Students can read another student's request at `/requests/:id` | Critical | P1 | 2 | 2 | Fix |
| 2 | H-04 | Failed logins write passwords to the server log | Critical | P1 | 1 | 3 | Fix |
| 3 | H-05 | The form at `/requests/new` accepts cross-site submissions without a CSRF token | Major | P1 | 2 | 5 | Fix |
| 4 | H-11 | A database outage exposes stack traces, paths and the database username on every page | Major | P1 | 1 | 6 | Fix |
| 5 | H-12 | The navbar logout link lets another site end a session through a GET request | Minor | P1 | 1 | 7 | Fix |
| 6 | H-07 | Refreshing `/requests` after submission creates a duplicate | Major | P1 | 1.5 | 8.5 | Fix |
| 7 | H-09 | At 500 requests, `/admin/queue` takes nine seconds against the two-second NFR-01 limit | Major | P1 | 4 | 12.5 | Fix |
| 8 | H-10 | The stylesheet hides keyboard focus on every page | Major | P2 | 0.5 | 13 | Fix |
| 9 | H-06 | The status pills on `/requests` communicate status by color alone | Major | P2 | 1.5 | 14.5 | Fix |
| 10 | H-13 | Long purpose text pushes the `/requests` table off narrow screens | Minor | P2 | 1 | 15.5 | Fix |
| 11 | H-02 | The login heading says “Registar Office” | Trivial | P3 | 0.25 | 15.75 | Fix |
| | | **16-hour cutoff** | | | | **15.75** | **0.25 left** |
| 12 | H-14 | Staff queue timestamps are eight hours behind Philippine time | Major | P2 | 2 | 17.75 | Defer |
| 13 | H-08 | Excel garbles ñ in names exported from `/admin/export` | Minor | P2 | 2 | 19.75 | Defer |
| 14 | H-03 | `/admin/reports/monthly` returns HTTP 500 for an empty month | Major | P3 | 3 | 22.75 | Defer |
| 15 | H-15 | `/admin/import` fails above 1,000 student rows | Major | P4 | 5 | 27.75 | Defer |

### Known issues for the exercise system

The four deferred fixes total **12 hours**. These entries belong in the Campus Document Request System's release notes.

- **H-14** — Staff can add eight hours to the displayed UTC time during the showcase, so the two-hour conversion fix can follow the queue performance work.
- **H-08** — Staff can import the CSV using UTF-8 in Excel and check names against the source before use, allowing the export fix to wait.
- **H-03** — Only the office head needs the report at month end, so schedule the empty-month fix before the next reporting cycle.
- **H-15** — Bulk import is due next semester and absent from the showcase, so reserve its five hours for that release.

The H numbers below refer to Project HANAP, which has a separate 16-hour window. The decision column records the original plan. Current status reflects later merges and [post-merge verification](evidence.md).

## Header & Summary (Project HANAP `H-01`–`H-15`)

| Measure | Hours |
|---|---:|
| Fix window | 16.0 h |
| Total estimated effort (`H-01`–`H-15`) | 26.5 h |
| Selected within window (`H-01`, `H-04`, `H-11`, `H-03`, `H-05`, `H-02`, `H-06`) | 15.5 h |
| Unused window buffer | 0.5 h |
| Deferred (`H-07`–`H-10`, `H-12`–`H-15`) | 11.0 h |

> **History note:** An earlier draft (`7cf7639:docs/testing-Lab1point1/triage.md`) placed `H-07` (2.5 h) inside the 16.0 h window and deferred `H-11` (2.0 h). PR #64 (`82e339b`) re-ordered **Critical/P1 `H-11`** above **Major/P2 `H-07`** so all three Critical issues (`H-01`, `H-04`, `H-11`) fit inside the 16.0 h cutoff (15.5 h used; 0.5 h buffer). `H-07` was fixed after the original window in PR #81. The decision column preserves the original 16-hour plan. The last column gives the latest outcome.

## Ordered Project Triage Table (`H-01`–`H-15`)

Requirement IDs below reference [REQUIREMENTS.md](../REQUIREMENTS.md) (`FR-01`–`FR-10`, `NFR-01`–`NFR-05`). Where earlier syllabus/sheet notes used alternate IDs (for example `FR-12` or `NFR-01` for logout), those mismatches are noted explicitly in [test-cases.md](test-cases.md).

| Order | ID | Test Case / DEF Cross-Ref | Defect | Where It Shows (Route / File) | Severity | Priority | Est. (h) | Running (h) | Decision | Current Status |
|---:|---|---|---|---|---|---|---:|---:|---|---|
| 1 | H-01 | TC-089 / DEF-007 (Sheet contradiction — see [defect-log.md](defect-log.md)) | Custody handover confirmation does not enforce verification checkboxes server-side; controls sit outside confirm form and confirmation state is not validated. | `/admin/handover/:claimId/confirm`; `views/pages/custodyHandover.ejs`; `controllers/itemController.js` | Critical | P1 | 3.0 | 3.0 | Fix | **Fixed (`ee7a400`, PR `#67`)** — post-merge retest `550875e` (`61/61`); schema gaps open (Issue 7) |
| 2 | H-04 | TC-092 / DEF-008 | Handover confirm/reject and item-status updates are not atomic inside a row-locked transaction, risking inconsistent records on concurrent actions or partial failure. | `/admin/handover/:claimId/confirm`, `/admin/handover/:claimId/reject`; `controllers/itemController.js`; `models/claimModel.js`; `models/itemReportModel.js` | Critical | P1 | 3.0 | 6.0 | Fix | **Fixed (`de418ae`, PR `#68`)** — post-merge retest `550875e` (`61/61`) |
| 3 | H-11 | TC-099 / DEF-009 | Ownership challenge answers are stored in plaintext (and serialized `hanap-scrypt-v1` hashes exceed `VARCHAR(500)` on MySQL: 4=465 bytes, 5=581 bytes). | `db/schema.sql`, `project_hanap (4).sql`, `supabase_schema.sql` *(already `TEXT`)*, `migrations/autoMigrate.js`, `migrations/hashOwnershipAnswers.js`, `services/answerMatch.js`, `controllers/itemController.js` | Critical | P1 | 2.0 | 8.0 | Fix | **Fixed (`626ae2d`, PR `#66`)** — post-merge retest `550875e` (`61/61`) |
| 4 | H-03 | TC-091 / DEF-011 (distinct from DEF-005 / TC-086 UI dropdown) | Logout is implemented as a state-changing `GET /logout` without CSRF protection, allowing preload/link-triggered logout. | `/logout`; `routes/authRoutes.js`; `app.js`; `controllers/authController.js`; `views/partials/navbar.ejs`; `views/pages/403.ejs` | Major | P1 | 2.0 | 10.0 | Fix | **Fixed (`abdffeb`, PR `#69`)** — post-merge retest `550875e` (`61/61`); `/login` CSRF also enforced |
| 5 | H-05 | TC-093 / DEF-012 | Claim escalation updates status separately from its system-message/audit trail and does not conditionally match the previously validated status. | `/claims/:id/status` (`action=escalated`); `controllers/itemController.js`; `models/claimModel.js` | Major | P1 | 2.0 | 12.0 | Fix | **Fixed (`b934d5b`, PR `#70` + `626ae2d`, PR `#66`)** — post-merge retest `550875e` (`61/61`) |
| 6 | H-02 | TC-090 / **DEF-001** (TC-031; *priority note below*) | Oversized photo uploads can be rejected by the upstream proxy/platform with HTTP `413` before Multer runs, interrupting submission and losing draft input. | `/items/new`; report multipart POST routes; `middleware/reportUpload.js`; `views/pages/reportItem.ejs`; `views/pages/editReport.ejs` | Major | P1 *(see note)* | 2.0 | 14.0 | Fix | Fixed in #80. Hosted HTTP 413 retained the title and focused the error. Local signed-in create and edit recovered on retry. |
| 7 | H-06 | TC-094 / **DEF-002** (TC-063) | Expired AI Assistant sessions can return raw CSRF/401/403 errors instead of a consistent `401 AUTH_REQUIRED` sign-in prompt. | `/api/assistant/chat`, `/assistant/chat`; `app.js`; `public/js/assistant.js` | Major | P2 | 1.5 | 15.5 | Fix | **Fixed (`eb69da6`, PR `#72`)** — post-merge retest `550875e` (`61/61`) |
| — | — | **--- 16.0 h FIX WINDOW CUTOFF (15.5 h selected; 0.5 h buffer) ---** | — | — | — | — | — | — | — | — |
| 8 | H-07 | TC-095 / DEF-014 | Institutional login reveals whether an account exists, enabling account enumeration. | `/login`; `controllers/authController.js` | Major | P2 | 2.5 | 18.0 | Defer | Fixed in #81. Unknown institutional email and wrong password returned the same 401 alert. |
| 9 | H-08 | TC-096 / **DEF-003** (TC-033) | Match-preview Back/close flow lost report form data on the initial QA build. | `/items/new` match preview; `views/pages/reportItem.ejs` | Major | P2 | 2.0 | 20.0 | Defer | Fixed (90b312b). Five draft fields and one photo restored. Report count stayed at 12. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) |
| 10 | H-09 | TC-097 / **DEF-004** (TC-066) | Admin navigation clipped around the 1024px breakpoint on the initial QA build. | Admin pages; `views/partials/navbar.ejs`; `public/css/style.css` | Major | P2 | 2.0 | 22.0 | Defer | Fixed (90b312b). Audits fit at 390, 1024, 1280 and 1440 px. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) |
| 11 | H-10 | TC-098 / **DEF-005** (TC-086; also TC-102 Escape gap) | Account dropdown/logout interaction had a QA FAIL (`F3.2-03`) and `#userMenuDropdown` lacked an `Escape` key handler and focus management on `82e339b`. | Authenticated navigation; `views/partials/navbar.ejs` | Major | P2 | 1.0 | 23.0 | Defer | Fixed (abdffeb). Mouse, outside click, Enter, Space and Escape worked. Logout expired the cookie and protected dashboard access. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) |
| 12 | H-12 | TC-100 / DEF-013 | Unmatched JSON routes can return a misleading match-check-specific 404 message. | JSON/API 404 handler | Minor | P3 | 1.0 | 24.0 | Defer | Fixed in #82. Missing API routes use neutral JSON. Browser 404 pages remain HTML. |
| 13 | H-13 | TC-101 | Claims views use repeated correlated subqueries that may degrade as claim/chat volume grows. | `/claims` and claim dashboards | Minor | P3 | 1.0 | 25.0 | Defer | Verified in #84. Local list and dashboard database p95 were 15.45 and 30.84 ms with 500 added claims and 5,000 messages. Ties use message ID. |
| 14 | H-14 | TC-102 / DEF-010 | Dialogs and `#userMenuDropdown` lack complete accessibility semantics, focus management, and uniform `Escape` handling. | Match dialog (`reportItem.ejs`) and `#userMenuDropdown` (`navbar.ejs`) | Minor | P3 | 1.0 | 26.0 | Defer | Fixed in #83. Edge verified named controls, keyboard focus, Escape, modal tab cycling and disclosure state. |
| 15 | H-15 | TC-103 / **DEF-006** | Custody terminal hardcoded guest-style `Ticket #G-` prefix for non-guest claimants (fixed in PR `#75`). | `/admin/handover/:claimId`; `views/pages/custodyHandover.ejs` | Trivial | P4 | 0.5 | 26.5 | Defer *(later fixed)* | **Fixed (`550875e`, PR `#75`)** — post-merge retest `550875e` (`61/61`) + CDP screenshots |

## Key ID & Priority Reconciliations

1. **H-02 (P1) vs. DEF-001 / TC-031 (P2):**
   - **Why they differ:** The project triage (`H-02`) grades **P1** because an upstream HTTP `413 FUNCTION_PAYLOAD_TOO_LARGE` blocks submission entirely and drops unsaved form input before Express runs. The manual defect log (`DEF-001`) grades **P2** because the standard browser flow already enforces a `> 5 MB` check, client compression, and a `3.8 MB` payload guard (a partial workaround, confirmed locally in `DEF-001-local-oversized-server-retest.png`).
   - **Reconciled stance:** Treat **H-02 / DEF-001** as **Major**, **P1 in the engineering fix window** (direct-POST / proxy failure mode), while retaining `DEF-001`'s recorded **P2** sheet history for traceability.
2. **H-06 (TC-094) vs. DEF-002 (TC-063):**
   - Both refer to expired AI Assistant sessions showing raw CSRF errors instead of `401 AUTH_REQUIRED`. `TC-063` is the original Lab 1.1 manual test case; `TC-094` is the `H-06` row in `HANAP_System_Test_Cases.csv`. Both routes (`/api/assistant/chat` and `/assistant/chat`) must behave identically.
3. **H-03 (TC-091) vs. DEF-005 (TC-086):**
   - **Distinct defects sharing the logout area:** `H-03` (`TC-091`, Major/P1) is a **security defect** (`GET /logout` mutates session without CSRF). `DEF-005` (`TC-086`, Minor/P3, sheet `F3.2-03`) is a **UI interaction defect** (user dropdown menu/logout marked FAIL on the initial 2026-12-18 pass, later retested visually in `docs/evidence/DEF-005-student-user-dropdown.png`). Fixing `H-03` does **not** close `DEF-005` or the `#userMenuDropdown` `Escape` gap (`H-10`/`H-14`/`TC-102`).
4. **TC-089 Contradiction (Sheet `PASS` vs. Actual `FAIL`):**
   - Reconciled with `H-01`: the source sheet recorded `PASS`, while its own `Actual` notes and `docs/evidence/TC-089-admin-release-allowed-defect.png` (`"Success! Physical custody release confirmed for claim #11."`) prove failure. DEF-007 was fixed in PR #67 (`ee7a400`) and retested at `550875e`.
5. **DEF-006 / TC-103 (`H-15`):**
   - The former guest prefix affected only the label. Originally deferred as Trivial/P4 (Minor/P3 in the manual log), the issue was fixed in PR #75 and retested at `550875e`.

## Original Manual Defect Log Triage (`DEF-001`–`DEF-006`)

| ID | Cross-Ref | Severity | Priority | Current Status |
|---|---|---|---|---|
| DEF-001 | H-02 / TC-031, TC-090 | Major | P2 *(H-02 triage: P1)* | Fixed in #80. Hosted HTTP 413 retained the title and focused the error. Local signed-in create and edit recovered on retry. |
| DEF-002 | H-06 / TC-063, TC-094 | Major | P2 | **Fixed (`eb69da6`, PR `#72`)** — post-merge retest `550875e` (`61/61`) |
| DEF-003 | H-08 / TC-033, TC-096 | Minor | P3 | Fixed (90b312b). Five draft fields and one photo restored. Report count stayed at 12. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) |
| DEF-004 | H-09 / TC-066, TC-097 | Minor | P3 | Fixed (90b312b). Audits fit at 390, 1024, 1280 and 1440 px. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) |
| DEF-005 | H-10 / TC-086, TC-098 | Minor | P3 | Fixed (abdffeb). Mouse, outside click, Enter, Space and Escape worked. Logout expired the cookie and protected dashboard access. [Edge](../evidence/TC-033-066-086-102-browser-retest.txt) |
| DEF-006 | H-15 / TC-103 | Minor *(H-15: Trivial)* | P3 *(H-15: P4)* | **Fixed (`550875e`, PR `#75`)** — post-merge retest `550875e` (`61/61`) + CDP screenshots |

Counts for `DEF-001`–`DEF-006`: **6 total** (0 Critical, 2 Major, 4 Minor, 0 Trivial; 0 P1 in sheet log / 1 P1 when cross-mapped to H-02, 2 P2, 4 P3).
Counts for Project HANAP `H-01`–`H-15`: **15 total** (3 Critical, 8 Major, 3 Minor, 1 Trivial; 6 P1, 5 P2, 3 P3, 1 P4).

## Deferral Justifications

- **H-07 (Major/P2, 2.5 h):** Does not fit in the remaining 0.5 h buffer after Critical/P1 fixes (`H-01`, `H-04`, `H-11`), P1 fixes (`H-03`, `H-05`, `H-02`), and `H-06`. PR #81 resolved it after that window.
- **H-08 / DEF-003 (Major/P2, 2.0 h):** Fix already merged on `main` `90b312b`; DB retest scheduled after the 16-hour window passed on a929a84.
- **H-09 / DEF-004 (Major/P2, 2.0 h):** Desktop/1024px layout merged in `6b05c80` / `90b312b`; mobile regression check scheduled after P1 security/integrity work.
- **H-10 / DEF-005 (Major/P2, 1.0 h):** PR #69 fixed Escape while the broader account-menu review was deferred to the accessibility pass.
- **H-12 (Minor/P3, 1.0 h):** Misleading API 404 wording is lower impact than security, custody, or data-integrity defects.
- **H-13 (Minor/P3, 1.0 h):** Performance tuning should follow measured claim/chat volume and `EXPLAIN` plans.
- **H-14 (Minor/P3, 1.0 h):** Full dialog/dropdown accessibility (including menu semantics and dialog focus) needs a dedicated keyboard and assistive-technology pass.
- **H-15 / DEF-006 (Trivial/P4, 0.5 h):** The cosmetic ticket prefix did not block release or compromise authorization, and PR #75 later corrected it.

## Known Issues (for README in Laboratory 16)

The five follow-ups passed their defined checks on 0a68412. The original deferrals above explain the schedule. The following limits apply to the evidence.

- Uploads. [Hosted 413](../evidence/TC-090-hosted.txt) used an anonymous test form. [Local create and edit](../evidence/TC-031-090-upload-retest.txt) used signed-in accounts with a controlled proxy.
- Accessibility. [Edge keyboard check](../evidence/TC-102-keyboard-retest.txt) covers roles and keyboard behavior. A spoken screen reader was outside this check.
- Performance. The [Benchmark](../evidence/TC-101-performance.txt) uses a local fixture and does not establish hosted latency.
- Custody. Structured ID and custody fields remain a separate schema follow-up in [Issue 7](github-issue-drafts.md).
