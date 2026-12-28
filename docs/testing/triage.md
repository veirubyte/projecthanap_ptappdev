# Part D — Triage, Fix, Retest

**Project:** Project HANAP — Campus Lost & Found System  
**Course:** CCIT 106 — Final Laboratory 1.1, Part D

> [!IMPORTANT]
> **Separation of Handout Exercise vs. Project HANAP Triage**  
> The Lab 1.1 handout's generic 15-defect classroom triage exercise is **separate** from Project HANAP's own `H-01`–`H-15` engineering triage table below. Project HANAP happens to have 15 identified items (`H-01`–`H-15`), all derived from HANAP's actual routes, views, database schema, and manual QA findings—none of the handout's fictional sample defects are substituted here. The handout's 15-defect exercise (if graded separately in class) is **not** included in this repository document.

## Status Honesty Rule

Until individual split PRs (see [pr-split-plan.md](pr-split-plan.md)) actually merge to `main` and are retested on merged `main`:

- Fixes verified on unmerged local branches are labeled **`Verified locally at [SHA], post-merge retest pending`**.
- Nothing unmerged is labeled **`Fixed on main`** or **`Pass (retest)`**.
- Items partially addressed on `main` at `90b312b` (PR #60) remain open until DB-backed / mobile post-merge retests confirm closure.

## Header & Summary (Project HANAP `H-01`–`H-15`)

| Measure | Hours |
|---|---:|
| Fix window | 16.0 h |
| Total estimated effort (`H-01`–`H-15`) | 26.5 h |
| Selected within window (`H-01`, `H-04`, `H-11`, `H-03`, `H-05`, `H-02`, `H-06`) | 15.5 h |
| Unused window buffer | 0.5 h |
| Deferred (`H-07`–`H-10`, `H-12`–`H-15`) | 11.0 h |

> **History note:** An earlier draft (`7cf7639:docs/testing-Lab1point1/triage.md`) placed `H-07` (2.5 h) inside the 16.0 h window and deferred `H-11` (2.0 h). PR #64 (`82e339b`) re-ordered **Critical/P1 `H-11`** above **Major/P2 `H-07`** so all three Critical/P1 issues (`H-01`, `H-04`, `H-11`) fit inside the 16.0 h cutoff (15.5 h used; 0.5 h buffer). `H-07` remains a high-priority pre-production follow-up.

## Ordered Project Triage Table (`H-01`–`H-15`)

Requirement IDs below reference [REQUIREMENTS.md](../REQUIREMENTS.md) (`FR-01`–`FR-10`, `NFR-01`–`NFR-05`). Where earlier syllabus/sheet notes used alternate IDs (for example `FR-12` or `NFR-01` for logout), those mismatches are noted explicitly in [test-cases.md](test-cases.md).

| Order | ID | Test Case / DEF Cross-Ref | Defect | Where It Shows (Route / File) | Severity | Priority | Est. (h) | Running (h) | Decision | Current Status |
|---:|---|---|---|---|---|---|---:|---:|---|---|
| 1 | H-01 | TC-089 (Sheet contradiction — see [defect-log.md](defect-log.md)) | Custody handover confirmation does not enforce verification checkboxes server-side; controls sit outside confirm form and confirmation state is not validated. | `/admin/handover/:claimId/confirm`; `views/pages/custodyHandover.ejs`; `controllers/itemController.js` | Critical | P1 | 3.0 | 3.0 | Fix | **Verified locally at `c4cea359` / `818e83c` (integrated `9d588bd`), post-merge retest pending** *(schema gaps noted in [evidence.md](evidence.md))* |
| 2 | H-04 | TC-092 | Handover confirm/reject and item-status updates are not atomic inside a row-locked transaction, risking inconsistent records on concurrent actions or partial failure. | `/admin/handover/:claimId/confirm`, `/admin/handover/:claimId/reject`; `controllers/itemController.js`; `models/claimModel.js`; `models/itemReportModel.js` | Critical | P1 | 3.0 | 6.0 | Fix | **Verified locally at `c4cea359` / `818e83c` (integrated `9d588bd`), post-merge retest pending** *(2-conn race & trigger rollbacks passed)* |
| 3 | H-11 | TC-099 | Ownership challenge answers are stored in plaintext (and serialized `hanap-scrypt-v1` hashes exceed `VARCHAR(500)` on MySQL: 4=465 bytes, 5=581 bytes). | `db/schema.sql`, `project_hanap (4).sql`, `supabase_schema.sql` *(already `TEXT`)*, `migrations/autoMigrate.js`, `migrations/hashOwnershipAnswers.js`, `services/answerMatch.js`, `controllers/itemController.js` | Critical | P1 | 2.0 | 8.0 | Fix | **Verified locally at `e938b3c2`+`8991d7ef`+`c4cea359` (integrated `daba53a`), post-merge retest pending** *(truncated single-string `#207` & mixed `#208` fixed)* |
| 4 | H-03 | TC-091 (distinct from DEF-005 / TC-086 UI dropdown) | Logout is implemented as a state-changing `GET /logout` without CSRF protection, allowing preload/link-triggered logout. | `/logout`; `routes/authRoutes.js`; `app.js`; `controllers/authController.js`; `views/partials/navbar.ejs`; `views/pages/403.ejs` | Major | P1 | 2.0 | 10.0 | Fix | **Verified locally at `bc9b2033` / `15ab177` (integrated `daba53a`), post-merge retest pending** *(`/login` also removed from `CSRF_EXEMPT`)* |
| 5 | H-05 | TC-093 | Claim escalation updates status separately from its system-message/audit trail and does not conditionally match the previously validated status. | `/claims/:id/status` (`action=escalated`); `controllers/itemController.js`; `models/claimModel.js` | Major | P1 | 2.0 | 12.0 | Fix | **Verified locally at `c4cea359`+`8991d7ef` (integrated `daba53a`), post-merge retest pending** *(`action='returned'` ENUM parity fixed & verified)* |
| 6 | H-02 | TC-090 / **DEF-001** (TC-031; *priority note below*) | Oversized photo uploads can be rejected by the upstream proxy/platform with HTTP `413` before Multer runs, interrupting submission and losing draft input. | `/items/new`; report multipart POST routes; `middleware/reportUpload.js`; `views/pages/reportItem.ejs`; `views/pages/editReport.ejs` | Major | P1 *(see note)* | 2.0 | 14.0 | Fix | **App-level verified locally at `bc9b2033`+`c4cea359` (integrated `9d588bd`), post-merge retest pending** *(upstream Vercel `413` requires staging check)* |
| 7 | H-06 | TC-094 / **DEF-002** (TC-063) | Expired AI Assistant sessions can return raw CSRF/401/403 errors instead of a consistent `401 AUTH_REQUIRED` sign-in prompt. | `/api/assistant/chat`, `/assistant/chat`; `app.js`; `public/js/assistant.js` | Major | P2 | 1.5 | 15.5 | Fix | **Partial on `main` `90b312b`; full fix verified locally at `bc9b2033` / `15ab177` (integrated `9d588bd`), post-merge retest pending** |
| — | — | **--- 16.0 h FIX WINDOW CUTOFF (15.5 h selected; 0.5 h buffer) ---** | — | — | — | — | — | — | — | — |
| 8 | H-07 | TC-095 | Institutional login reveals whether an account exists, enabling account enumeration. | `/login`; `controllers/authController.js` | Major | P2 | 2.5 | 18.0 | Defer | Deferred (high-priority pre-production follow-up) |
| 9 | H-08 | TC-096 / **DEF-003** (TC-033) | Match-preview Back/close flow lost report form data on the initial QA build. | `/items/new` match preview; `views/pages/reportItem.ejs` | Major | P2 | 2.0 | 20.0 | Defer | Deferred in window; fix merged in `main` `90b312b`, DB-backed post-merge retest pending |
| 10 | H-09 | TC-097 / **DEF-004** (TC-066) | Admin navigation clipped around the 1024px breakpoint on the initial QA build. | Admin pages; `views/partials/navbar.ejs`; `public/css/style.css` | Major | P2 | 2.0 | 22.0 | Defer | Deferred in window; desktop/1024px fix in `6b05c80`/`90b312b`, mobile check pending |
| 11 | H-10 | TC-098 / **DEF-005** (TC-086; also TC-102 Escape gap) | Account dropdown/logout interaction had a QA FAIL (`F3.2-03`) and `#userMenuDropdown` lacked an `Escape` key handler and focus management on `82e339b`. | Authenticated navigation; `views/partials/navbar.ejs` | Major | P2 | 1.0 | 23.0 | Defer | Deferred (`bc9b2033` Escape + focus return verified locally via Edge CDP, post-merge retest pending; `role="menu"`/`aria-controls` deferred in `H-14`) |
| 12 | H-12 | TC-100 | Unmatched JSON routes can return a misleading match-check-specific 404 message. | JSON/API 404 handler | Minor | P3 | 1.0 | 24.0 | Defer | Deferred |
| 13 | H-13 | TC-101 | Claims views use repeated correlated subqueries that may degrade as claim/chat volume grows. | `/claims` and claim dashboards | Minor | P3 | 1.0 | 25.0 | Defer | Deferred |
| 14 | H-14 | TC-102 | Dialogs and `#userMenuDropdown` lack complete accessibility semantics, focus management, and uniform `Escape` handling. | Match dialog (`reportItem.ejs`) and `#userMenuDropdown` (`navbar.ejs`) | Minor | P3 | 1.0 | 26.0 | Defer | Deferred |
| 15 | H-15 | TC-103 / **DEF-006** | Custody terminal hardcodes guest-style `Ticket #G-` prefix for non-guest claimants (`custodyHandover.ejs` baseline lines 70, 169, 222; `c4cea359` lines 70, 181, 245). | `/admin/handover/:claimId`; `views/pages/custodyHandover.ejs` | Trivial | P4 | 0.5 | 26.5 | Defer | Deferred (backlog PR: `fix/DEF-006-ticket-prefix`, excluded from 7-H set) |

## Key ID & Priority Reconciliations

1. **H-02 (P1) vs. DEF-001 / TC-031 (P2):**
   - **Why they differ:** The project triage (`H-02`) grades **P1** because an upstream HTTP `413 FUNCTION_PAYLOAD_TOO_LARGE` blocks submission entirely and drops unsaved form input before Express runs. The manual defect log (`DEF-001`) grades **P2** because the standard browser flow already enforces a `> 5 MB` check, client compression, and a `3.8 MB` payload guard (a partial workaround, confirmed locally in `DEF-001-local-oversized-server-retest.png`).
   - **Reconciled stance:** Treat **H-02 / DEF-001** as **Major**, **P1 in the engineering fix window** (direct-POST / proxy failure mode), while retaining `DEF-001`'s recorded **P2** sheet history for traceability until staging verifies upstream proxy `413` behavior.
2. **H-06 (TC-094) vs. DEF-002 (TC-063):**
   - Both refer to expired AI Assistant sessions showing raw CSRF errors instead of `401 AUTH_REQUIRED`. `TC-063` is the original Lab 1.1 manual test case; `TC-094` is the `H-06` row in `HANAP_System_Test_Cases.csv`. Both routes (`/api/assistant/chat` and `/assistant/chat`) must behave identically.
3. **H-03 (TC-091) vs. DEF-005 (TC-086):**
   - **Distinct defects sharing the logout area:** `H-03` (`TC-091`, Major/P1) is a **security defect** (`GET /logout` mutates session without CSRF). `DEF-005` (`TC-086`, Minor/P3, sheet `F3.2-03`) is a **UI interaction defect** (user dropdown menu/logout marked FAIL on the initial 2026-12-18 pass, later retested visually in `docs/evidence/DEF-005-student-user-dropdown.png`). Fixing `H-03` does **not** close `DEF-005` or the `#userMenuDropdown` `Escape` gap (`H-10`/`H-14`/`TC-102`).
4. **TC-089 Contradiction (Sheet `PASS` vs. Actual `FAIL`):**
   - Reconciled with `H-01`: the source sheet recorded `PASS`, while its own `Actual` notes and `docs/evidence/TC-089-admin-release-allowed-defect.png` (`"Success! Physical custody release confirmed for claim #11."`) prove failure. Tracked as `H-01` (Critical/P1) until merged and retested on `main`.
5. **DEF-006 / TC-103 (`H-15`):**
   - Maps directly to hardcoded `Ticket #G-<%= claim.id %>` in `views/pages/custodyHandover.ejs` (lines 70, 169, 222). Cosmetic/role-misleading only; kept **Deferred (Minor in DEF-006 log / Trivial P4 in H-15 triage)**.

## Own Defect Log Triage (`DEF-001`–`DEF-006`)

| ID | Cross-Ref | Severity | Priority | Current Status |
|---|---|---|---|---|
| DEF-001 | H-02 / TC-031, TC-090 | Major | P2 *(H-02 triage: P1)* | Open — local Express/Multer guard confirmed; upstream proxy 413 staging check pending; split PR `fix/DEF-001-upload-draft-recovery` |
| DEF-002 | H-06 / TC-063, TC-094 | Major | P2 | Open — partial fix in `main` `90b312b`; full fix in split PR `fix/DEF-002-assistant-auth-expiry`; post-merge retest pending |
| DEF-003 | H-08 / TC-033, TC-096 | Minor | P3 | Open — implemented in `main` `90b312b`; DB-backed post-merge retest pending |
| DEF-004 | H-09 / TC-066, TC-097 | Minor | P3 | Open — desktop/1024px landed in `6b05c80` / `90b312b`; mobile check pending |
| DEF-005 | H-10 / TC-086, TC-098 | Minor | P3 | Open — distinct from H-03; dropdown renders in local retest screenshot, Escape/focus fix pending |
| DEF-006 | H-15 / TC-103 | Minor *(H-15: Trivial)* | P3 *(H-15: P4)* | Open (Deferred) — hardcoded `#G-` prefix in `custodyHandover.ejs` |

Counts for `DEF-001`–`DEF-006`: **6 total** (0 Critical, 2 Major, 4 Minor, 0 Trivial; 0 P1 in sheet log / 1 P1 when cross-mapped to H-02, 2 P2, 4 P3).  
Counts for Project HANAP `H-01`–`H-15`: **15 total** (3 Critical, 8 Major, 3 Minor, 1 Trivial; 5 P1, 6 P2, 3 P3, 1 P4).

## Deferral Justifications

- **H-07 (Major/P2, 2.5 h):** Does not fit in the remaining 0.5 h buffer after Critical/P1 fixes (`H-01`, `H-04`, `H-11`), P1 fixes (`H-03`, `H-05`, `H-02`), and `H-06`. Treat as a **high-priority pre-production blocker** before real campus rollout.
- **H-08 / DEF-003 (Major/P2, 2.0 h):** Fix already merged on `main` `90b312b`; requires DB-backed retest rather than new code inside the 16.0 h window.
- **H-09 / DEF-004 (Major/P2, 2.0 h):** Desktop/1024px layout merged in `6b05c80` / `90b312b`; mobile regression check scheduled after P1 security/integrity work.
- **H-10 / DEF-005 (Major/P2, 1.0 h):** Account-menu keyboard/Escape handling and focus polish scheduled for next UI/accessibility pass.
- **H-12 (Minor/P3, 1.0 h):** Misleading API 404 wording is lower impact than security, custody, or data-integrity defects.
- **H-13 (Minor/P3, 1.0 h):** Performance tuning should follow measured claim/chat volume and `EXPLAIN` plans.
- **H-14 (Minor/P3, 1.0 h):** Full dialog/dropdown accessibility (including `#userMenuDropdown` Escape) needs a dedicated keyboard and assistive-technology pass.
- **H-15 / DEF-006 (Trivial/P4, 0.5 h):** Cosmetic ticket prefix; does not block custody release or compromise authorization.

## Known Issues (for README in Laboratory 16)

- **H-07 — Login account enumeration:** Unregistered institutional emails may receive a distinguishable response compared with wrong-password attempts; verify test accounts through authorized setup only.
- **H-08 / DEF-003 — Match-preview form state:** Post-merge DB retest pending for the `90b312b` fix; recheck fields and reselect photos after returning from match preview until confirmed.
- **H-09 / DEF-004 — Admin navigation (mobile):** Desktop/1024px clipping was fixed in `6b05c80` / `90b312b`; mobile viewport verification is still pending.
- **H-10 / DEF-005 & H-14 — Account dropdown Escape & focus:** Pressing `Escape` closes match-preview dialogs, assistant panel, and mobile nav, **not** `#userMenuDropdown`; click outside or use mouse/Enter until fixed.
- **H-12 — JSON 404 message:** Unknown JSON/API routes may display a match-check-specific 404 message; rely on HTTP status and server logs.
- **H-13 — Claims list performance:** `/claims` dashboards may slow down with large claim/chat datasets while correlated subqueries await measurement.
- **H-15 / DEF-006 — Ticket prefix:** Non-guest claims display `Ticket #G-<id>` in the custody terminal; treat it as a numeric claim ID, not a guest indicator.

## Retest & Commit Checklist

- Open one reviewed PR per defect from `main` `90b312b` following [pr-split-plan.md](pr-split-plan.md) — **do not merge bundled PR #64 alongside split PRs**.
- After each PR merges to `main`, retest its linked test case(s) on merged `main` and capture log/screenshot evidence.
- Only **after** a passing post-merge retest on `main`: change defect status to `Fixed (<merge SHA>)` and test-case result to `Pass (retest)`.
- Keep deferred defects labeled `Deferred (reason)` and listed under Known Issues in `README.md` for Laboratory 16.
