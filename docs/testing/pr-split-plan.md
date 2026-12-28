# Split-PR Plan — Replacing Bundled PR #64

> [!CAUTION]
> **DO NOT merge bundled PR #64 (`82e339b61bbd5b880c2daa1cb4a28bd1990f62e6`) AND reapply the same patches in split PRs.**
> Merging PR #64 and then opening individual fix PRs duplicates every change, creates merge conflicts, and defeats per-defect review and rollback. Keep PR #64 closed/superseded (preserving its commit history and evidence screenshots for reference) once the ordered split PRs below replace it from `main` (`90b312b`).

## Purpose

PR #64 (`82e339b`) bundles Lab 1.1 docs, Lab 1.2 test infrastructure, 70 screenshots, database schema dumps, and multiple defect fixes into one 136-file diff (+4,684 / −284 lines) on top of `main` (`90b312b`, Merge PR #60 `fix/final-qa-combined`). Per Lab 1.1 Part D / Step 10, each actual defect should ship on its own reviewable branch and pull request (`fix/<DEF-or-H-ID>-short-name`), ordered by dependency, with the automated test suite and documentation in separate PRs.

## Already Merged on `main` (`90b312b`) — Do Not Re-Duplicate

Before splitting, verify what PR #59 (`6b05c80`) and PR #60 (`90b312b`) already landed on `main`:

- **DEF-002 / H-06 (partial):** `app.js` returned 401 `AUTH_REQUIRED` on `/api/assistant/chat` only when a CSRF token was supplied on an expired session; PR #64 broadens this to both `/api/assistant/chat` and `/assistant/chat` regardless of whether a token was sent.
- **DEF-003 / H-08 (implemented, retest pending):** Match-preview return/draft handling landed in PR #60 (`90b312b`); local screenshot `docs/evidence/DEF-003-retest-after-back.png` shows the overlay restored. Needs DB-backed post-merge retest before closing.
- **DEF-004 / H-09 (desktop/1024px landed, mobile pending):** Admin navbar clipping at 1024px/1536px was addressed in PR #59 (`6b05c80`) and PR #60 (`90b312b`); `docs/evidence/DEF-004-admin-nav-1024.png` and `docs/evidence/DEF-004-admin-nav-1280.png` show `Audit Logs` visible. Mobile viewport verification remains open.

## Dependency Order Overview

```mermaid
flowchart TD
    Main["main (90b312b)"] --> PR1["PR 1: App/Server Split, Test Config & lib/validation.js"]
    PR1 --> PR2["PR 2: H-11 (TC-099) Schema Widening, Answer Hashing & Match Service"]
    PR1 --> PR5["PR 5: H-03 (TC-091) POST-Only CSRF Logout"]
    PR1 --> PR7["PR 7: DEF-001 / H-02 (TC-031/090) Upload Validation & Draft Recovery"]
    PR1 --> PR8["PR 8: DEF-002 / H-06 (TC-063/094) Assistant Session Expiry 401"]
    PR2 --> PR3["PR 3: H-01 (TC-089) Server-Side Handover Verification"]
    PR3 --> PR4["PR 4: H-04 (TC-092) Atomic Handover Transactions & Row Locks"]
    PR4 --> PR6["PR 6: H-05 (TC-093) Atomic Conditional Claim Escalation"]
    PR2 --> PR9["PR 9: Automated Test Suite (Lab 1.2)"]
    PR5 --> PR9
    PR6 --> PR9
    PR7 --> PR9
    PR8 --> PR9
    PR9 --> PR10["PR 10: Reconciled Docs & Lab Evidence"]
```

## Split PRs (Base: `main` at `90b312b`)

| Order | Branch | PR Title & Defect ID in Description | Owned Files | Depends On | Swarm Source Branch |
|---:|---|---|---|---|---|
| 1 | `chore/app-server-validation` | Split `server.js` from `app.js`, add `/health`, test-DB guard, and pure `lib/validation.js` (Lab 1.2 prereq) | `app.js` (export only, `/health`), `server.js`, `config/db.js`, `package.json`, `package-lock.json`, `nodemon.json` (if updated), `.gitignore`, `.env.test.example`, `lib/validation.js` | `main` (`90b312b`) | Subset of `fix/pr64-auth-upload-setup` + `fix/pr64-tests-lab2` |
| 2 | `fix/H-11-hash-ownership-answers` | **H-11 (TC-099):** Widen challenge columns to `TEXT`, add `'returned'` ENUM parity, hash legacy answers idempotently (`looksLikeCorruptedHashValue`), and isolate private answers | `db/schema.sql`, `project_hanap (4).sql` *(already `TEXT` + `'returned'`)*, `supabase_schema.sql` *(already `TEXT` + `'returned'`)*, `migrations/autoMigrate.js`, `migrations/hashOwnershipAnswers.js`, `services/answerMatch.js`, and H-11-only hunks in `controllers/itemController.js` | PR 1 | `fix/pr64-schema-crypto` (`e938b3c2` + `8991d7ef`) + H-11 hunk from `fix/pr64-handover-claims` (`c4cea359`) |
| 3 | `fix/H-01-handover-verification` | **H-01 (TC-089):** Require and enforce custody handover verification checkboxes server-side (`422`) | `views/pages/custodyHandover.ejs` (form association, unchecked by default), H-01 hunks in `controllers/itemController.js` (`confirmHandover`) and `models/claimModel.js` | PR 1, PR 2 | H-01 hunks from `fix/pr64-handover-claims` (`c4cea359`) |
| 4 | `fix/H-04-atomic-handover` | **H-04 (TC-092):** Make handover confirm/reject atomic with transactions and `FOR UPDATE` row locks | H-04 hunks in `controllers/itemController.js` (`withDatabaseTransaction`, `confirmHandover`, `rejectHandover`, `closeCompetingClaimsForItem`), `models/claimModel.js`, `models/itemReportModel.js` | PR 3 | H-04 hunks from `fix/pr64-handover-claims` (`c4cea359`) |
| 5 | `fix/H-03-post-csrf-logout` | **H-03 (TC-091):** Convert logout to CSRF-protected `POST /logout` (`GET` returns `405`); also remove `/login` from `CSRF_EXEMPT` | `routes/authRoutes.js`, `app.js` (remove `/logout` & `/login` from `CSRF_EXEMPT`), `controllers/authController.js`, `views/partials/navbar.ejs` (+ minimal `#userMenuDropdown` Escape handler), `views/pages/403.ejs`, `expireMissingAccountSession` hunks in `controllers/itemController.js` | PR 1 | H-03 hunks from `fix/pr64-auth-upload-setup` (`bc9b2033`) + hunk in `c4cea359` |
| 6 | `fix/H-05-atomic-claim-escalation` | **H-05 (TC-093):** Make claim escalation conditional on expected status inside one transaction | H-05 hunks in `controllers/itemController.js` (`updateClaimStatus`) and `models/claimModel.js` (`escalateClaimStatus`) | PR 4 | H-05 hunks from `fix/pr64-handover-claims` (`c4cea359`) |
| 7 | `fix/DEF-001-upload-draft-recovery` | **DEF-001 / H-02 (TC-031, TC-090):** Preserve safe draft fields, clean up temp files, and return `422`/`303` cleanly on report submission | `middleware/reportUpload.js`, `public/js/photoUploadHelper.js` (verified, no edit needed), `views/pages/reportItem.ejs`, `views/pages/editReport.ejs`, report-validation/PRG hunks in `controllers/itemController.js` | PR 1 | H-02 hunks from `fix/pr64-auth-upload-setup` (`bc9b2033`) + report contract hunks from `fix/pr64-handover-claims` (`c4cea359`) |
| 8 | `fix/DEF-002-assistant-auth-expiry` | **DEF-002 / H-06 (TC-063, TC-094):** Return consistent `401 AUTH_REQUIRED` JSON for expired assistant sessions on both endpoints | H-06 hunks in `app.js` (incl. trailing-slash normalization) and `public/js/assistant.js` (verified) | PR 1 | H-06 hunks from `fix/pr64-auth-upload-setup` (`bc9b2033`) |
| 9 | `test/automated-suite-lab1.2` *(avoids colliding with existing `origin/test/automated-suite` at `5844c13`)* | Add Lab 1.2 Vitest/Supertest automated suite (27 unit + 33 route = 60 tests), guarded DB reset, and regression coverage (no app code mixed in) | `vitest.config.js`, `tests/setup/reset-test-db.js`, `tests/setup/run-test-db.js`, `tests/helpers/session.js`, `tests/validation.test.js`, `tests/routes.test.js`, plus updates to `tests/e2e_live_audit.js`, `tests/test_button_center_clicks.js`, `tests/test_icons_render.js`, `tests/test_google_oauth.js` (line ~459), `tests/test_system_audit_fixes.js` (lines ~493, ~798, ~858), `tests/test_overhaul_fixes.js` (`testHandoverCompletion()`) | PRs 1–8 | `fix/pr64-tests-lab2` (`dcb7f286`) |
| 10 | `docs/lab1.1-1.2-testing-evidence` | Add reconciled Lab 1.1 & Lab 1.2 testing docs, logs, and 70 screenshot files in singular `docs/evidence/` (no source/test edits) | `docs/testing/*.md`, `docs/testing/*.log`, `docs/testing/test-run.txt`, `docs/testing/HANAP_System_Test_Cases.csv`, `docs/evidence/*` (renamed from PR #64's plural `docs/evidences/` via Option A), `docs/HANAP_Security_Business_Rules.md`, `docs/HANAP_User_Manual.md`, `docs/evidence.md`, `docs/testing-Lab1point2/*` (optional archive) | PR 9 + post-merge retest | `docs/pr64-lab1.1-1.2-reconcile` |

> [!NOTE]
> **Optional separate chore PR:** `docs/generate_hanap_docs.js`, `docs/HANAP_User_Manual.md`, and `docs/HANAP_Security_Business_Rules.md` are unrelated to Lab 1.1/1.2 defect fixes and can be split into `docs/manuals-and-rules` to keep PR 10 tight and focused solely on testing evidence.

## PR-Level Safety & Rollout Notes

- **PR 1 (`app.js`/`server.js`):** Confirm Vercel serverless entry under `api/` still imports `app.js` cleanly without invoking `app.listen()`. Verify `.env.test.example` has a **blank** `DB_PASSWORD=` and `DB_NAME=campus_system_test`, and `.env.test` is git-ignored.
- **PR 2 (`H-11`):** Back up the target database before running `migrations/hashOwnershipAnswers.js`. Execute schema widening (`TEXT` on both `secret_challenge` and `secret_answer` in MySQL; `supabase_schema.sql` is already `TEXT` on PostgreSQL) **before** converting plaintext answers to `hanap-scrypt-v1` hashes (1=113, 4=465, 5=581 bytes); verify running the migration twice makes the second run a strict no-op. Note: hashed answers use `timingSafeEqual` (exact normalized match, 100 or 0 per question), whereas legacy plaintext retains fuzzy fallback.
- **PR 3 & PR 4 (`H-01`, `H-04`):** Split `controllers/itemController.js` carefully by hunk so reviewers can inspect verification enforcement (`H-01`) separately from transaction locking (`H-04`). Do **not** squash `H-01` and `H-04` together unless reviewers explicitly agree.
- **PR 5 (`H-03`):** Check all views for remaining `href="/logout"` links before merging (zero found in `bc9b2033` audit). Removing `'/login'` from `CSRF_EXEMPT` fixes the baseline `POST /login` gap (`302 /dashboard` w/o `_csrf` reproduced in Phase 1); `/register` and `/forgot-password/*` remain exempt (all templates already emit `_csrf`). Legacy tests `tests/test_google_oauth.js:459`, `tests/test_system_audit_fixes.js:493,798,858`, and `tests/test_overhaul_fixes.js` (`testHandoverCompletion()`) carry outdated pre-fix expectations and must be updated in PR 9.
- **PR 3 / PR 6 (`H-01`, `H-05`) schema notes:** Coordinator kept H-01 authoritative-evidence schema gaps (`claims` lacks ID document/number, custody desk log ref, and per-box `verify_*` officer/timestamp columns; `peer_meetup` guest/escalated claims lack a `custody_received_at` intake path) explicitly documented rather than widening unrelated tables. Follow-up `8991d7ef` (`daba53a`, included in PR 2) added `'returned'` to `db/schema.sql:92,151` and `autoMigrate.js` ENUMs (`project_hanap (4).sql` and `supabase_schema.sql` already included `'returned'`); claim `308` (`action='returned'`) now passes on strict MariaDB.
- **PR 2 (`H-11`) follow-up:** `8991d7ef` (`daba53a`) replaced `looksLikeCorruptedHashedArray()` with `looksLikeCorruptedHashValue()`, verified rejecting both single-string `#207` and mixed-array `#208` with zero hash fragments leaked. *(Note: merge PR 2 before PR 6 if relying on `action='returned'` in MySQL/MariaDB.)*
- **PR 7 (`DEF-001` / `H-02`):** App-level Multer errors cover local Node/Express requests; upstream reverse-proxy / Vercel `413 FUNCTION_PAYLOAD_TOO_LARGE` limits cannot be eliminated purely inside Express and must be verified separately on staging.
- **PR 9 (`test/automated-suite-lab1.2`):** Uses `-lab1.2` suffix locally so it never collides with existing `origin/test/automated-suite` (`5844c13`). Never merge PR 9 before PRs 1–8 if regression tests enforce fixed behavior; otherwise CI on `main` turns red.
- **PR 10 (`docs`):** Wait until PRs 1–9 merge to `main` and post-merge retests run on merged `main` before changing any defect status from `Verified locally at [SHA], post-merge retest pending` to `Fixed (<merge SHA>)` / `Pass (retest)`.

## Follow-Up / Deferred Branches (Outside 16.0 h Window)

| Priority | Branch | IDs | Notes |
|---|---|---|---|
| High (pre-prod) | `fix/H-07-login-enumeration` | H-07 / TC-095 | Unify institutional account-not-found and wrong-password login errors to prevent account enumeration. |
| Retest only | — (already in `90b312b`) | DEF-003 / H-08 / TC-033, TC-096 | Retest DB-backed match-preview Back/draft flow on merged `main`. |
| Verify mobile | `fix/DEF-004-admin-nav-mobile` (only if mobile fails) | DEF-004 / H-09 / TC-066, TC-097 | Desktop/1024px landed in `6b05c80` / `90b312b`; check mobile viewport before closing. |
| Next UI pass | `fix/H-14-user-dropdown-aria` | DEF-005 / H-10 / H-14 / TC-086, TC-098, TC-102 | `#userMenuDropdown` `Escape` closing + focus return already landed in PR 5 (`bc9b2033`, verified locally via Edge CDP); only ARIA `role="menu"` / `aria-controls` / focus-trap polish remains deferred. |
| Backlog | `fix/H-12-api-404-message` | H-12 / TC-100 | Return route-specific JSON 404 messages instead of match-check-specific text. |
| Backlog | `perf/H-13-claims-queries` | H-13 / TC-101 | Measure query plans before optimizing correlated subqueries on `/claims`. |
| Backlog | `a11y/H-14-dialog-menu-semantics` | H-14 / TC-102 | Full keyboard/focus-trap and assistive-technology pass across dialogs and menus. |
| Backlog | `fix/DEF-006-ticket-prefix` | DEF-006 / H-15 / TC-103 | Remove hardcoded `Ticket #G-` prefix for non-guest claimants in `views/pages/custodyHandover.ejs` (baseline `82e339b` lines 70, 169, 222; after `c4cea359` lines 70, 181, 245). Explicitly excluded from the minimal 7-H patch set per coordinator decision. |

## Complete PR #64 File Accounting

Every non-image file in `git diff --name-status 90b312b..82e339b` maps to one PR above:

- **PR 1:** `.gitignore`, `app.js`, `config/db.js`, `lib/validation.js`, `package.json`, `package-lock.json`, `server.js`
- **PR 2:** `db/schema.sql`, `migrations/hashOwnershipAnswers.js`, `services/answerMatch.js` (+ `project_hanap (4).sql`, `supabase_schema.sql`, `migrations/autoMigrate.js` added by swarm `fix/pr64-schema-crypto`)
- **PR 3 / 4 / 6:** `controllers/itemController.js`, `models/claimModel.js`, `models/itemReportModel.js`, `views/pages/custodyHandover.ejs`
- **PR 5:** `controllers/authController.js`, `routes/authRoutes.js`, `views/pages/403.ejs`, `views/partials/navbar.ejs`
- **PR 7:** `middleware/reportUpload.js`, `views/pages/editReport.ejs`, `views/pages/reportItem.ejs`
- **PR 8:** `app.js` (assistant hunk; plus `public/js/assistant.js` checked in swarm `fix/pr64-auth-upload-setup`)
- **PR 9:** `vitest.config.js`, `tests/helpers/session.js`, `tests/routes.test.js`, `tests/setup/reset-test-db.js`, `tests/setup/run-test-db.js`, `tests/validation.test.js`, `tests/e2e_live_audit.js`, `tests/test_button_center_clicks.js`, `tests/test_icons_render.js`
- **PR 10 (and optional docs chore PR):** `docs/testing/*`, `docs/evidence/*` (renamed from PR #64's `docs/evidences/`), `docs/testing-Lab1point2/*`, `docs/evidence.md`, `docs/HANAP_Security_Business_Rules.md`, `docs/HANAP_User_Manual.md`, `docs/generate_hanap_docs.js`
