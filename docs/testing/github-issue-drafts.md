# GitHub Issue Drafts — Deferred, Open, and Staging-Only Items

> Historical drafts. See [current triage](triage.md) for the results of PRs #80 through #84 before filing any issue.

Copy-paste-ready issue drafts covering every deferred, partial, or open finding remaining after PRs `#65`–`#75` merged into `main` (`550875e1b3241378184bdc25c9491a176ad576bc`). None of these issues are filed automatically by agents.

---

## Issue 1 — `[Security][H-07] Institutional login reveals whether an account exists`

- **Labels:** `security`, `bug`, `P2`, `pre-production-blocker`
- **Severity / Priority:** Major / P2 (Deferred outside 16.0 h window — **high-priority pre-production blocker**)
- **Cross-Ref:** `H-07`, `TC-095` (`TC-005` related)
- **Body:**
  > ### Summary
  > Institutional login responses can distinguish an unregistered `@my.cspc.edu.ph` / `@cspc.edu.ph` email from an existing account with an incorrect password, enabling account enumeration.
  >
  > ### Where
  > - `POST /login` — `controllers/authController.js`
  > - `views/pages/login.ejs`
  >
  > ### Expected Behavior
  > Unknown institutional accounts and wrong-password attempts return the same generic message, HTTP status (`401`), and comparable timing (keep dummy bcrypt check on missing users).
  >
  > ### Acceptance Criteria
  > - Unregistered institutional email and valid email + wrong password produce identical status code and user-facing copy.
  > - Automated route test verifies identical response body/status for both paths.
  > - Zero regression on MFA/OAuth/guest sign-in.

---

## Issue 2 — `[Staging][DEF-001/H-02] Verify upstream Vercel/proxy HTTP 413 handling on >5 MB photo uploads`

- **Labels:** `bug`, `staging`, `P1-triage / P2-log`, `uploads`
- **Severity / Priority:** Major / P1 (`H-02` triage) or P2 (`DEF-001` manual log) — local Express/Multer fix merged in PR `#71` (`3fb73b2`); **upstream staging boundary unverified**
- **Cross-Ref:** `DEF-001`, `H-02`, `TC-031`, `TC-090`
- **Body:**
  > ### Summary
  > Local Express/Multer rejects a `5,242,881`-byte upload cleanly (`"Each photo must be 5 MB or smaller."`, safe draft fields preserved, zero DB rows, temp files deleted — merged in PR `#71`). However, deployed Vercel serverless functions enforce an edge request limit (~4.5 MB) returning HTTP `413 FUNCTION_PAYLOAD_TOO_LARGE` before Express runs.
  >
  > ### Verification Needed
  > - Test normal browser flow (compression + `3.8 MB` guard) on staging with a `> 5 MB` image.
  > - Test direct multipart POST (`5,242,881` bytes) against staging URL and document actual HTTP status and UX.
  > - Confirm whether client-side rejection prevents reaching the edge `413` limit for standard users.

---

## Issue 3 — `[UI][DEF-004/H-09] Verify Admin navigation bar on mobile viewports (375px / 390px)`

- **Labels:** `ui`, `responsive`, `P3` (`H-09` triage: `P2`)
- **Severity / Priority:** Minor (`DEF-004`) / Major (`H-09`) — desktop `1024px` / `1280px` clipping resolved in PR `#59` (`6b05c80`) & PR `#60` (`90b312b`); **mobile viewport retest pending**
- **Cross-Ref:** `DEF-004`, `H-09`, `TC-066`, `TC-097`
- **Body:**
  > ### Summary
  > `Audit Logs` is visible at `1024px` (`docs/evidence/DEF-004-admin-nav-1024.png`) and `1280px` (`docs/evidence/DEF-004-admin-nav-1280.png`), but mobile viewports (`375×812`, `390×844`) have not yet been verified post-merge on `main` (`550875e`).
  >
  > ### Acceptance Criteria
  > - Open `/admin/dashboard` at `375×812`, `390×844`, and `1024×768`.
  > - Confirm all admin nav links (including `Audit Logs`) are visible, unclipped, and clickable without horizontal overflow.
  > - Attach screenshots to `docs/evidence/` and close `DEF-004` only if all pass.

---

## Issue 4 — `[A11y][H-14/H-10/DEF-005] Complete ARIA menu semantics and focus management for dialogs and #userMenuDropdown`

- **Labels:** `accessibility`, `enhancement`, `P3` (`H-10`: `P2`, `H-14`: `P3`)
- **Severity / Priority:** Minor / P3 (Deferred) — note `#userMenuDropdown` `Escape` closing and focus return **already merged in PR `#69` (`abdffeb`)**
- **Cross-Ref:** `H-14`, `H-10`, `DEF-005`, `TC-086`, `TC-098`, `TC-102`
- **Body:**
  > ### Summary
  > PR `#69` added `Escape` closing and focus restoration to `#userMenuDropdown` in `views/partials/navbar.ejs`. Complete dialog/menu accessibility polish remains deferred.
  >
  > ### Remaining Work
  > - Add `aria-controls`, `role="menu"` / `role="menuitem"` (or disclosure pattern verification), and keyboard arrow navigation where appropriate on `#userMenuDropdown`.
  > - Audit focus trapping/return in `#reportMatchOverlay` (`views/pages/reportItem.ejs`) and `#rejectModal` (`views/pages/custodyHandover.ejs`).
  > - Verify with keyboard-only navigation and a screen reader.

---

## Issue 5 — `[API][H-12] Return route-specific JSON 404 messages instead of match-check-specific text`

- **Labels:** `bug`, `api`, `P3`
- **Severity / Priority:** Minor / P3 (Deferred)
- **Cross-Ref:** `H-12`, `TC-100`
- **Body:**
  > ### Summary
  > Unmatched JSON/API routes can return a misleading match-check-specific 404 message instead of a generic route/resource-not-found JSON error.
  >
  > ### Acceptance Criteria
  > - Requesting unknown `/api/...` routes returns HTTP `404` JSON with a generic `{ error: "Endpoint not found." }` (or route-accurate message).
  > - Add route regression test verifying status `404` and non-misleading copy.

---

## Issue 6 — `[Performance][H-13] Profile and optimize correlated subqueries in /claims views`

- **Labels:** `performance`, `P3`
- **Severity / Priority:** Minor / P3 (Deferred)
- **Cross-Ref:** `H-13`, `TC-101`
- **Body:**
  > ### Summary
  > `/claims` and related dashboards execute repeated correlated subqueries for thumbnails/latest messages, which may slow down as claim/chat volume grows.
  >
  > ### Acceptance Criteria
  > - Benchmark current queries with representative seeded volume using `EXPLAIN`.
  > - Optimize only measured bottlenecks (joins/window functions/indexes) while keeping MySQL & PostgreSQL parity.
  > - Record before/after latency.

---

## Issue 7 — `[Security/Schema][H-01 follow-up] Add structured identity-evidence & custody receipt columns for peer_meetup guest/escalated handovers`

- **Labels:** `security`, `schema`, `enhancement`, `P2`
- **Severity / Priority:** Medium / P2 follow-up (flagged during PR `#67` / `H-01` implementation; not widened in the minimal 7-H patch set)
- **Cross-Ref:** `H-01`, `TC-089`
- **Body:**
  > ### Summary
  > PR `#67` (`ee7a400`) enforces `verify_item_match` and `verify_ownership` server-side (`422`) and requires `custody_received_at` for `found` + `security_desk` items. Two schema-level gaps remain explicitly documented:
  > 1. `claims` has no structured ID document/number, custody desk log reference, or per-checkbox officer/timestamp verification columns (only `proof_details`, claimant account record, and free-text `claim_messages`/`audit_logs`).
  > 2. `peer_meetup` guest/escalated claims have no `custody_received_at` intake path (`acceptItemCustody` covers `security_desk` found items only).
  >
  > ### Acceptance Criteria
  > - Design and migrate structured verification/audit columns (MySQL + PostgreSQL parity).
  > - Confirm whether `peer_meetup` escalated/guest claims must pass through a physical desk intake step before release.
  > - Add regression tests for missing structured proof.

---

## Issue 8 — `[Chore][QA] Refresh legacy offline scripts, SRS priorities/gaps, CSV quoting, and AI-dev log`

- **Labels:** `documentation`, `tests`, `chore`, `P3`
- **Severity / Priority:** Minor / P3 (Documentation & test maintenance)
- **Cross-Ref:** Lab 1.1 & Lab 1.2 audit notes in `docs/testing/test-cases.md` and `docs/testing/lab1.2-handoff-checklist.md`
- **Body:**
  > ### Items
  > 1. Update legacy offline scripts carrying pre-fix expectations:
  >    - `tests/test_google_oauth.js:459` (`req.query.next` vs `req.body?.next`)
  >    - `tests/test_system_audit_fixes.js:493` (`/logout?next=` vs `403.ejs` POST `/logout`), `:798` (pre-H-06 `403` vs `401 AUTH_REQUIRED`), `:858` (POST `/login` without `_csrf`)
  >    - `tests/test_overhaul_fixes.js` (`testHandoverCompletion()` expects pre-H-01/H-05 behavior)
  > 2. Update `docs/REQUIREMENTS.md` with explicit Must/Should priorities (currently 15 TBD requirements vs Lab 1.1 rubric mention of 20 Must) and cover `FR-01` registration, `NFR-01` bcrypt work factor, `NFR-02` `.env` isolation, AI Assistant, and JSON 404.
  > 3. Quote comma-containing Expected Result cells in `docs/testing/HANAP_System_Test_Cases.csv` (`TC-097`, `TC-098`, `TC-102`).
  > 4. Link any numbered AI-assisted development log to `docs/testing/test-cases.md`.
