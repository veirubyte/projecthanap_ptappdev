# Part C — Defect Log

`DEF-001` through `DEF-005` were recorded during the initial manual QA run on 2026-12-18. `DEF-006`'s discovery date, build SHA, and environment were not supplied in the source sheet. The initial 2026-12-18 QA sheet did not record build SHA, browser version, OS, or deployment target; those fields stay marked `Not recorded` rather than inferred.

> [!NOTE]
> **Evidence folder reconciliation (Option A applied):** PR #64 (`82e339b`) originally stored **70** screenshot files under plural `docs/evidences/`; Option A renamed it via `git mv` to Lab 1.1's required singular `docs/evidence/` (all 70 files preserved, zero deleted). Every link below points to an actual tracked file in `../evidence/` so there are **zero broken links**. See [test-cases.md](test-cases.md#evidence-directory-reconciliation) for details.

> [!IMPORTANT]
> **Status honesty rule:** No unmerged branch commit is labeled `Fixed on main` or `Pass (retest)`. Unmerged fixes verified in the `@db-verifier` Phase 2 integration stack (`9d588bd`) are labeled **`Verified locally at [SHA], post-merge retest pending`**. For the separate `H-01`–`H-15` engineering triage table, see [triage.md](triage.md).

## Summary Table (`DEF-001`–`DEF-006`)

| ID | Cross-Ref (`H-xx` / `TC-xx`) | Title | Severity | Priority | Status | Assigned |
|---|---|---|---|---|---|---|
| DEF-001 | H-02 / TC-031, TC-090 | Oversized photo upload interrupts submission and loses form data | Major | P2 *(H-02 triage: P1)* | Verified locally at `bc9b2033`+`c4cea359` (`9d588bd`), post-merge retest pending; **upstream proxy `413` staging check pending** | Development Team |
| DEF-002 | H-06 / TC-063, TC-094 | Assistant shows CSRF error after session expires | Major | P2 | Partial in `main` `90b312b`; **verified locally at `bc9b2033` (`9d588bd`), post-merge retest pending** | Development Team |
| DEF-003 | H-08 / TC-033, TC-096 | Match-preview return clears report draft | Minor | P3 | Open — implemented in `main` `90b312b`; DB-backed post-merge retest pending | Development Team |
| DEF-004 | H-09 / TC-066, TC-097 | Admin navigation bar clips `Audit Logs` button | Minor | P3 | Open — desktop/1024px landed in `6b05c80` / `90b312b`; mobile check pending | Development Team |
| DEF-005 | H-10 / TC-086, TC-098 *(distinct from H-03 / TC-091)* | User dropdown menu / logout marked failed (`F3.2-03`) | Minor | P3 | Open — local retest shows menu opens; `#userMenuDropdown` Escape gap remains (`TC-102` / `H-14`) | Development Team |
| DEF-006 | H-15 / TC-103 | Non-guest claimants assigned guest-style `G-` ticket prefix | Minor *(H-15: Trivial)* | P3 *(H-15: P4)* | Open (Deferred) | Development Team |

## Also Tracked in Engineering Triage (`H-xx`, Not Given `DEF-xxx` Numbers in Initial Sheet)

To avoid hiding Critical/P1 bugs that were discovered by code/QA review rather than numbered in the initial `DEF-001`–`DEF-006` sheet:

- **H-01 / TC-089 (Critical/P1) — Custody handover verification not enforced server-side:** Source sheet mistakenly marked `PASS`, contradicting its own `Actual` notes and screenshots ([TC-089-admin-unchecked-boxes.png](../evidence/TC-089-admin-unchecked-boxes.png) and [TC-089-admin-release-allowed-defect.png](../evidence/TC-089-admin-release-allowed-defect.png), which shows `"Success! Physical custody release confirmed for claim #11."`). Phase 1 baseline (`82e339b`) confirmed checkboxes sit outside `<form>` and `peer_meetup` claim #104 showed queue/detail mismatch (`false` vs `true`). **Status:** **Verified locally at `c4cea359` / `818e83c` (`9d588bd`), post-merge retest pending** (Vitest + Edge CDP verified). **Remaining schema gaps:** (a) `claims` has no ID document/number, custody desk log ref, or per-box `verify_*` officer/timestamp columns; (b) `peer_meetup` guest/escalated claims have no `custody_received_at` intake path (`acceptItemCustody` covers `security_desk` found items only).
- **H-03 / TC-091 (Major/P1) — State-changing `GET /logout` without CSRF protection:** **Distinct from `DEF-005` (`TC-086` UI dropdown).** Also removes `'/login'` from `CSRF_EXEMPT` after Phase 1 reproduced `POST /login` w/o `_csrf` returning `302 /dashboard`. **Status:** **Verified locally at `bc9b2033` / `15ab177` (`9d588bd`), post-merge retest pending** (Vitest + Edge CDP verified).
- **H-04 / TC-092 (Critical/P1) — Non-atomic handover confirm/reject:** Unified `item_reports` → `claims` `FOR UPDATE` lock order verified in 2-connection MariaDB barrier race (`301`/`3010`) and trigger rollbacks (`302` `audit_logs`, `303` `claim_messages`). **Status:** **Verified locally at `c4cea359` / `818e83c` (`9d588bd`), post-merge retest pending**.
- **H-05 / TC-093 (Major/P1) — Non-atomic / stale-prone claim escalation:** Phase 1 baseline (`82e339b`) reproduced `updateClaimStatusQuery2` overwriting `approved` claim #103 → `rejected` and `approved -> escalated -> handover` failing (`"Item 22 is no longer active for custody handover."`). Phase 2 verified both stale-update race orders (`304`, `305`), rollback (`306`), and `approved -> escalated -> handover` (`307`). Follow-up `8991d7ef` (`daba53a`) added `'returned'` to `db/schema.sql:92,151` and `autoMigrate.js` ENUMs (`project_hanap (4).sql` and `supabase_schema.sql` already included `'returned'`); claim `308` (`action='returned'`) now passes (`302`, `claim='returned'`, `item='returned'`, `2` msgs, `2` audits). **Status:** **Verified locally at `c4cea359`+`8991d7ef` (`daba53a`), post-merge retest pending**.
- **H-11 / TC-099 (Critical/P1) — Plaintext ownership challenge answers & `VARCHAR(500)` `scrypt` truncation (5× `hanap-scrypt-v1` hashes = 581 bytes; 4 = 465 bytes):** Phase 1 baseline (`82e339b`) reproduced MySQL `ER_DATA_TOO_LONG` (`1406`) on 5 hashes and single-question secret copied verbatim into `claims.proof_details` (`"[Match Score: 100%] SECRET_MARKER_XYZ"`) and `claim_messages.message`. Phase 2 verified fresh `TEXT` schema, legacy `varchar(500)` widening, double-run migration idempotency (Run 1 updated `4`, Run 2 updated `0` with only 2 `SELECT`s), exact `113`/`465`/`581` bytes, round-trip `100/100/100`, mixed hash preservation, and zero plaintext leakage in DB or `GET /claims/:id`. Follow-up `8991d7ef` (`daba53a`) replaced `looksLikeCorruptedHashedArray()` with `looksLikeCorruptedHashValue()`, cleanly rejecting single-string `#207` and mixed-array `#208` with zero hash fragments leaked. **Documented semantic change:** hashed answers use `timingSafeEqual` (binary `100` or `0` per normalized question; NFC `ñ` == NFD `n\u0303`, no diacritic folding so `Pena` vs hashed `Peña` = `0%`); legacy plaintext retains fuzzy token/Levenshtein fallback. *(Uses `scrypt` N=16384/r=8/p=1, not `bcrypt`; `supabase_schema.sql` was already `TEXT`.)* **Status:** **Verified locally at `e938b3c2`+`8991d7ef`+`c4cea359` (`daba53a`), post-merge retest pending**.
- **H-07 / TC-095 (Major/P2) — Institutional login account enumeration:** Deferred outside 16.0 h window; high-priority pre-production follow-up.

---

## DEF-006 — Non-guest claimant assigned guest-style ticket/case identifier

- **ID:** DEF-006
- **Title:** Non-guest claimants assigned guest-style `G-`-prefixed ticket/case identifiers in custody handover terminal
- **Found by:** Not recorded in source sheet.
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
- **Priority:** P3 in `DEF-006` log (P4 in `H-15` triage) — deferred; tracked as separate backlog PR `fix/DEF-006-ticket-prefix` (excluded from 7-H patch set; baseline `82e339b` lines 70/169/222, after `c4cea359` lines 70/181/245).
- **Traces to:** TC-103 (`H-15`); FR-07 (closest custody-tracking requirement in `docs/REQUIREMENTS.md`, which does not specify ticket prefixes).
- **Evidence:** [DEF-006-nonguest-g-prefix.png](../evidence/DEF-006-nonguest-g-prefix.png), [TC-103-admin-guest-terminal.png](../evidence/TC-103-admin-guest-terminal.png), [TC-103-admin-handover-queue-compare.png](../evidence/TC-103-admin-handover-queue-compare.png), [TC-103-guest-claim-guide-note.png](../evidence/TC-103-guest-claim-guide-note.png)
- **Assigned:** Development Team
- **Status:** Open (Deferred)
- **Retest:** After `fix/DEF-006-custody-ticket-prefix` merges to `main`, verify identifiers for guest, student, and staff claimants.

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
- **Traces to:** TC-086 (`F3.2-03`), TC-098 (`H-10`), TC-102 (`H-14`), FR-03.
- **Evidence:** [DEF-005-student-user-dropdown.png](../evidence/DEF-005-student-user-dropdown.png), [TC-086-student-after-logout-dashboard.png](../evidence/TC-086-student-after-logout-dashboard.png), [TC-086a-Logout-to-login.jpg](../evidence/TC-086a-Logout-to-login.jpg), [TC-086b-Dashboard-after-logout.jpg](../evidence/TC-086b-Dashboard-after-logout.jpg)
- **Assigned:** Development Team
- **Status:** Open — dropdown opens in local screenshot; `Escape` / focus management still missing; `H-03` CSRF-protected `POST /logout` verified separately.
- **Retest:** Required after merge on `main` (mouse, keyboard Enter/Space/Escape, outside click, `POST /logout`, post-logout `/dashboard` redirect).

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
- **Traces to:** TC-066 (`F7.1-01`), TC-097 (`H-09`), FR-04, NFR-05.
- **Evidence:** [DEF-004-admin-nav-1024.png](../evidence/DEF-004-admin-nav-1024.png), [DEF-004-admin-nav-1280.png](../evidence/DEF-004-admin-nav-1280.png), [TC-066-admin-dashboard-1440.png](../evidence/TC-066-admin-dashboard-1440.png)
- **Assigned:** Development Team
- **Status:** Open — desktop/1024px verified visually post-`90b312b`; mobile viewport retest pending before closing.
- **Retest:** Capture mobile viewport (375px / 390px) and 1024px screenshots on merged `main` and confirm all links remain operable.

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
On the initial build, returning redirected to `/items/new` and cleared previously entered fields. A PR #64 local retest screenshot ([DEF-003-retest-after-back.png](../evidence/DEF-003-retest-after-back.png)) shows the match-check overlay restored (`Blue Hydroflask`, `95% match`) after returning. A full DB-backed retest confirming all text fields and photo-input guidance has not yet been recorded.

### EXPECTED
Returning restores the match list and all entered report text values (and warns clearly if browser security requires reselecting local file inputs) without submitting or duplicating the report.

- **Severity:** Minor (H-08 triage: Major) — user loses unsaved input on navigation.
- **Priority:** P3 (H-08 triage: P2, deferred pending DB retest).
- **Traces to:** TC-033 (`F4.2-01`), TC-096 (`H-08`), FR-06.
- **Evidence:** [DEF-003-retest-after-back.png](../evidence/DEF-003-retest-after-back.png), [TC-033-student-match-preview.png](../evidence/TC-033-student-match-preview.png), [TC-033-No-high-matches.jpg](../evidence/TC-033-No-high-matches.jpg)
- **Assigned:** Development Team
- **Status:** Open — implemented on `main` `90b312b` (2026-12-19); DB-backed post-merge retest pending before changing to `Fixed (90b312b)`.
- **Retest:** Retest with a DB-backed report/match flow on `main`, verifying all five fields remain intact and zero duplicate rows are inserted.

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
- **Traces to:** TC-063 (`F3.3-04`), TC-094 (`H-06`). Not specified in current `docs/REQUIREMENTS.md` (no `FR-12` exists in `docs/REQUIREMENTS.md`).
- **Evidence:** [DEF-002-expired-assistant-retest.png](../evidence/DEF-002-expired-assistant-retest.png), [TC-063-student-assistant-help.png](../evidence/TC-063-student-assistant-help.png), [TC-063-Guest-report-help.jpg](../evidence/TC-063-Guest-report-help.jpg)
- **Assigned:** Development Team
- **Status:** Open — partial fix in `main` `90b312b`; full fix **verified locally at `bc9b2033` / `15ab177` (`9d588bd`), post-merge retest pending** (Vitest + Edge CDP verified).
- **Retest:** Verify expired-session `POST /api/assistant/chat` (with and without CSRF header), authenticated CSRF enforcement, and widget Sign In button on merged `main`.

## DEF-001 — Oversized photo upload loses form

- **ID:** DEF-001
- **Title:** Oversized photo upload interrupts report submission and loses form data
- **Found by:** Janel / Mherl, 2026-12-18 (per source sheet)
- **Test case:** TC-031 (`F4.1-03`); cross-ref **`H-02` (`TC-090`)**
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded.
- **Environment:** Browser-based report submission; browser/version, OS, and deployment target not recorded. The observed HTTP `413 FUNCTION_PAYLOAD_TOO_LARGE` is consistent with an upstream platform/proxy body limit (e.g., Vercel) intercepting the request before Express/Multer runs.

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
- **Traces to:** TC-031 (`F4.1-03`), TC-090 (`H-02`), FR-05, FR-07 (closest upload/intake reqs), NFR-03.
- **Evidence:** [DEF-001-local-oversized-server-retest.png](../evidence/DEF-001-local-oversized-server-retest.png), [TC-031-student-oversized-5mb.png](../evidence/TC-031-student-oversized-5mb.png), [TC-031-student-unsupported-file.png](../evidence/TC-031-student-unsupported-file.png), [TC-031-Unsupported-file.jpg](../evidence/TC-031-Unsupported-file.jpg)
- **Assigned:** Development Team
- **Status:** Open — local Express/Multer fix + draft recovery **verified locally at `bc9b2033`+`c4cea359` (`9d588bd`), post-merge retest pending** (Vitest + Edge CDP verified); **upstream Vercel/proxy `413` (~4.5 MB) still requires external staging verification**.
- **Retest:** Verify direct `5,242,881`-byte POST locally (clean error, preserved safe draft, zero DB rows, temp files cleaned up) **and** test through the deployed staging proxy.

## Defect Counts (`DEF-001`–`DEF-006`)

| Measure | Count |
|---|---:|
| Total defects (`DEF-001`–`DEF-006`) | 6 |
| Critical | 0 |
| Major | 2 |
| Minor | 4 |
| Trivial | 0 |
| P1 (sheet log / cross-mapped `H-02`) | 0 *(1 if counting `H-02` triage P1)* |
| P2 | 2 |
| P3 | 4 |
| P4 | 0 |
