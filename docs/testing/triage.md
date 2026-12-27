# Part D — Triage, Fix, Retest

**Project:** Project HANAP — Campus Lost & Found System  
**Course:** CCIT 106 — Final Laboratory 1.1, Part D

## Header & Summary

| Measure | Hours |
|---|---:|
| Fix window | 16.0 h |
| Total estimated effort (H-01–H-15) | 26.5 h |
| Fixed within window (H-01, H-04, H-11, H-03, H-05, H-02, H-06) | 15.5 h |
| Deferred (H-07–H-10, H-12–H-15) | 11.0 h |

## Ordered Triage Table

| Order | ID | Defect | Where It Shows (Route / File) | Severity | Priority | Estimate (h) | Running Total (h) | Decision |
|---:|---|---|---|---|---|---:|---:|---|
| 1 | H-01 | Custody handover confirmation does not enforce verification protocol server-side; terminal checkboxes are presentation-only and confirmation state is not validated. | `/admin/handover/:claimId/confirm`; custody handover terminal | Critical | P1 | 3.0 | 3.0 | Fix |
| 2 | H-04 | Handover confirm/reject and item-status updates are not atomic, so concurrent actions or partial failure can leave records inconsistent. | `/admin/handover/:claimId/confirm`, `/admin/handover/:claimId/reject` | Critical | P1 | 3.0 | 6.0 | Fix |
| 3 | H-11 | Ownership challenge answers are stored in plaintext, increasing exposure risk if database or backups are accessed. | Ownership challenge storage and verification | Critical | P1 | 2.0 | 8.0 | Fix |
| 4 | H-03 | Logout is implemented as a state-changing GET and is not protected as a CSRF-sensitive POST action. | `/logout`; authenticated navigation | Major | P1 | 2.0 | 10.0 | Fix |
| 5 | H-05 | Claim escalation updates status separately from its system-message/audit trail and is not conditional on the previously validated state. | `/claims/:id/status` (`action=escalated`) | Major | P1 | 2.0 | 12.0 | Fix |
| 6 | H-02 | Oversized photo uploads can be rejected by the platform/proxy with HTTP 413 before app-level upload handling, interrupting report submission. | `/items/new`; report multipart POST routes | Major | P1 | 2.0 | 14.0 | Fix |
| 7 | H-06 | An expired assistant session can return inconsistent technical 401/403/CSRF responses instead of a guided sign-in experience. | `/api/assistant/chat`; assistant UI | Major | P2 | 1.5 | 15.5 | Fix |
| — | — | **--- 16.0 h FIX WINDOW CUTOFF (15.5 h used; 0.5 h buffer remaining) ---** | — | — | — | — | — | — |
| 8 | H-07 | Institutional login reveals whether an account exists, enabling account enumeration. | `/login` | Major | P2 | 2.5 | 18.0 | Defer |
| 9 | H-08 | Match-preview Back/close flow can lose report form data. | `/items/new` match preview | Major | P2 | 2.0 | 20.0 | Defer |
| 10 | H-09 | Admin navigation can clip or crowd around the 1024px breakpoint. | Admin navigation | Major | P2 | 2.0 | 22.0 | Defer |
| 11 | H-10 | Account dropdown/logout interaction has limited keyboard and focus handling. | Authenticated navigation | Major | P2 | 1.0 | 23.0 | Defer |
| 12 | H-12 | Unmatched JSON routes can return a misleading match-check-specific 404 message. | JSON/API 404 handler | Minor | P3 | 1.0 | 24.0 | Defer |
| 13 | H-13 | Claims views use repeated correlated subqueries that may degrade as claim/chat volume grows. | `/claims` and claim dashboards | Minor | P3 | 1.0 | 25.0 | Defer |
| 14 | H-14 | Dialogs and dropdowns lack complete accessibility and keyboard semantics. | Match dialog and account dropdown | Minor | P3 | 1.0 | 26.0 | Defer |
| 15 | H-15 | Custody terminal uses a guest-style `G-` ticket prefix for non-guest claimants. | `/admin/handover/:claimId` | Trivial | P4 | 0.5 | 26.5 | Defer |

**16-hour fix-window cutoff:** Critical/P1 H-01, H-04, and H-11 are included before the cutoff. The selected fixes total **15.5 h**, leaving **0.5 h** unused; H-07–H-10 and H-12–H-15 total **11.0 h** deferred. Total estimated effort remains **26.5 h**.

## Deferral Justifications

- **H-08:** Defer because restoring browser and file-input state requires cross-browser reproduction and targeted UI testing beyond the 16-hour window.
- **H-09:** Defer because responsive navigation needs visual regression work across breakpoints after higher-risk security and custody defects.
- **H-10:** Defer because the account-menu keyboard behavior is lower risk than the in-window P1/P2 work and should be included in the next focused UI pass.
- **H-07:** Defer because its 2.5-hour P2 fix no longer fits after the Critical/P1 fixes and H-06; treat account enumeration as a high-priority follow-up before production, not as an accepted long-term issue.
- **H-12:** Defer because the misleading API diagnostic is lower impact than a crash, data-loss, or security blocker.
- **H-13:** Defer because query optimization should follow measured claim/chat volume and execution plans rather than speculative tuning.
- **H-14:** Defer because complete dialog and dropdown accessibility needs a dedicated keyboard and assistive-technology test pass.
- **H-15:** Defer because the misleading ticket prefix is cosmetic and does not block custody or account workflows.

## Known Issues (for README in Laboratory 16)

- **H-07 — Login account enumeration:** An unknown institutional email may receive a distinguishable response; verify test-account provisioning through authorized test setup instead of inferring account existence from login errors.
- **H-08 — Match-preview form state:** Returning from match preview may lose report fields or file-input state; recheck fields and reselect photos before submission.
- **H-09 — Admin navigation:** The admin navigation may clip or feel crowded around 1024px; use a wider viewport or the available responsive navigation.
- **H-10 — Account dropdown/logout:** The account menu may behave inconsistently; reload and retry the menu or use direct navigation if it closes unexpectedly.
- **H-12 — JSON 404 message:** An unknown JSON/API route may show a match-check-specific message; use the HTTP status and logs to identify the missing route.
- **H-13 — Claims list performance:** Claims dashboards may slow down with large claim/chat datasets; use smaller result sets while query performance is reviewed.
- **H-14 — Keyboard accessibility:** Match dialogs and account menus may not fully support focus trapping or keyboard behavior; avoid relying only on mouse input.
- **H-15 — Ticket prefix:** Non-guest claims may display a guest-style `G-` prefix; treat the identifier as a claim reference, not a role indicator.

## Own Defect Log Triage (DEF-001–DEF-006)

| ID | Severity | Priority | Status |
|---|---|---|---|
| DEF-001 | Major | P2 | Open |
| DEF-002 | Major | P2 | Open — fix reference `90b312b`; DB retest pending |
| DEF-003 | Minor | P3 | Open — fix reference `90b312b`; DB retest pending |
| DEF-004 | Minor | P3 | Open |
| DEF-005 | Minor | P3 | Open |
| DEF-006 | Minor | P3 | Open |

None of the six Project HANAP defects is Critical/P1: there are **2 Major/P2** defects (DEF-001, DEF-002) and **4 Minor/P3** defects (DEF-003–DEF-006). For any future Critical/P1 fix, use branch `fix/DEF-xxx-short-name`, with one branch and one reviewed PR per defect.

## Retest & Commit Checklist

- After each fix is merged, rerun the failing test case and capture the result and evidence.
- On a passing retest, set the defect status to `Fixed (<commit>)` and the test-case result to `Pass (retest)`.
- Set deferred defects to `Deferred (reason)` and list them under Known issues in `README.md` for Laboratory 16.
- Submit `docs/testing/` and `docs/evidence/` through a reviewed pull request.
