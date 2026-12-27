# Project HANAP — Defect Triage Exercise

This triage uses findings observed in the repository and the listed manual-QA confirmations. It is not a claim that every finding has been reproduced in every deployment/environment.

- **16-hour fix window:** 16.0 h
- **Total estimate:** 26.5 h
- **Hours fixed:** 16.0 h
- **Hours deferred:** 10.5 h

## Triage Table

| Order | ID | Defect | Where It Shows (Route / File) | Severity | Priority | Estimate (h) | Running Total (h) | Decision |
|---:|---|---|---|---|---|---:|---:|---|
| 1 | H-01 | Custody-handover confirmation does not enforce the verification protocol server-side: the terminal's checkboxes are presentation-only/default-checked, and the confirm handler does not require posted checkbox evidence or a recorded custody-received/verified state. | `/admin/handover/:claimId/confirm`; `views/pages/custodyHandover.ejs`; `controllers/itemController.js` (`confirmHandover`) | Critical | P1 | 3.0 | 3.0 | Fix |
| 2 | H-02 | A photo larger than 5 MB can fail outside the application because the platform/proxy request limit may return HTTP `413` before Multer's redirect handling; manual QA has confirmed the oversized-upload symptom. | `/items/new` and report multipart POST routes; `middleware/reportUpload.js` (`limits.fileSize: 5 MB`, `LIMIT_FILE_SIZE`); `app.js` proxy/platform boundary | Major | P1 | 2.0 | 5.0 | Fix |
| 3 | H-03 | Logout is a session/state-changing operation implemented and linked as `GET /logout` and is not protected as a CSRF-sensitive POST action, permitting avoidable link/preload/logout abuse. | `/logout`; `routes/authRoutes.js`; `controllers/authController.js` (`logout`); `views/partials/navbar.ejs` | Major | P1 | 2.0 | 7.0 | Fix |
| 4 | H-04 | Central handover confirm/reject and item-status updates are not a single atomic transaction, so concurrent confirm/reject actions or a partial failure can leave claim/item/custody records inconsistent. | `/admin/handover/:claimId/confirm`, `/admin/handover/:claimId/reject`; `controllers/itemController.js` (`confirmHandover`, `rejectHandover`); `models/claimModel.js` | Critical | P1 | 3.0 | 10.0 | Fix |
| 5 | H-05 | Claim escalation is a broad, non-transactional status change: the controller validates once but writes status separately from the system-message/audit trail, and the status `UPDATE` is not conditional/atomic against the previously validated state. | `/claims/:id/status` (`action=escalated`); `controllers/itemController.js` (`updateClaimStatus`); `models/claimModel.js` (`updateClaimStatusQuery2`, `updateClaimStatusQuery5`) | Major | P1 | 2.0 | 12.0 | Fix |
| 6 | H-06 | After the session expires, the assistant can produce inconsistent/technical 401/403/CSRF handling: manual QA confirms an expired-session 401/CSRF message instead of a consistently guided sign-in experience. | `/api/assistant/chat`; `app.js` assistant session/CSRF branch; `public/js/assistant.js`; `controllers/assistantController.js` | Major | P2 | 1.5 | 13.5 | Fix |
| 7 | H-07 | Institutional login reveals account existence (`Account not found`) when an unknown institutional email is used, while guest invalid credentials are phrased differently, enabling account enumeration and elevated RA 10173 privacy risk. | `/login`; `controllers/authController.js` (institutional “Account does not exist” branch); `views/pages/login.ejs` | Major | P2 | 2.5 | 16.0 | Fix |

| **16-hour cut-off — remaining items are deferred** |  |  |  |  |  |  | 16.0 | |
| 8 | H-08 | Manual QA confirms that the match-preview modal's Back/close flow can lose report form data; the implementation only hides the overlay and does not provide an explicit snapshot/restore workflow for browser/file-input state. | `/items/new` match preview; `views/pages/reportItem.ejs` (`reportMatchOverlay`, `reportMatchBack`, `closeReportMatchOverlay`) | Major | P2 | 2.0 | 18.0 | Defer |
| 9 | H-09 | The Admin navbar/navigation can clip or crowd at the 1024px breakpoint and nearby widths because large desktop navigation is compressed alongside a fixed brand and right controls. | Admin pages; `views/partials/navbar.ejs`; `public/css/style.css` | Major | P2 | 2.0 | 20.0 | Defer |
| 10 | H-10 | Account-dropdown behavior has manual-QA logout/dropdown issues and limited keyboard/focus handling (no Escape/focus management or robust `aria-controls` linkage in the dropdown implementation). | Authenticated pages; `views/partials/navbar.ejs` (`userMenuBtn`, `userMenuDropdown`, dropdown script) | Major | P2 | 1.0 | 21.0 | Defer |
| 11 | H-11 | Ownership challenge answers are stored in database columns as plaintext rather than a one-way verification representation, increasing the impact of database or backup exposure. | Report create/edit and claim verification; `project_hanap (4).sql`, `supabase_schema.sql` (`secret_answer`); `controllers/itemController.js`; `models/itemReportModel.js` | Critical | P1 | 2.0 | 23.0 | Defer |
| 12 | H-12 | JSON 404 responses use an incorrect match-check-specific message for unrelated missing JSON/API routes, which hides/misstates the actual error and makes API diagnosis harder. | All unmatched JSON routes; `app.js` (404 handler) | Minor | P3 | 1.0 | 24.0 | Defer |
| 13 | H-13 | `/claims` and related list views use repeated correlated subqueries for per-claim images and latest-message fields, creating avoidable query work that can degrade as claim/chat volume grows. | `/claims` and claim dashboards; `models/claimModel.js` (`showDashboard`, `showDashboardQuery2`, and other correlated subqueries) | Minor | P3 | 1.0 | 25.0 | Defer |
| 14 | H-14 | Several interactive controls lack complete accessible-dialog/dropdown semantics, including dialog focus trapping and account-menu Escape/focus behavior, limiting keyboard and assistive-technology use. | Match modal and account dropdown; `views/pages/reportItem.ejs`; `views/partials/navbar.ejs`; `views/partials/message.ejs` | Minor | P3 | 1.0 | 26.0 | Defer |
| 15 | H-15 | The custody terminal prefixes every claim with guest-style `Ticket #G-`, even for roles that are not guests, causing a misleading cosmetic/identity label. | `/admin/handover/:claimId`; `views/pages/custodyHandover.ejs` | Trivial | P4 | 0.5 | 26.5 | Defer |

## Deferral Justifications

- **H-08:** Defer H-08 because the 16-hour window is exhausted and restoring browser/file-input state needs cross-browser reproduction and targeted UI testing rather than a one-line fix.
- **H-09:** Defer H-09 because responsive navbar clipping requires visual regression work across breakpoints after higher-risk security and custody defects.
- **H-10:** Defer H-10 because it is less severe than the 16-hour window's P1/P2 blockers, although the account-menu keyboard behavior should be included in the next UI pass.
- **H-11:** Defer H-11 because migrating and verifying challenge-answer representations requires a careful data-security migration and compatibility plan beyond this window.
- **H-12:** Defer H-12 because it is a misleading API diagnostic rather than a crash or confirmed data-loss/security blocker.
- **H-13:** Defer H-13 because query tuning should be based on measured claim/chat volume and execution plans rather than speculative optimization.
- **H-14:** Defer H-14 because the 16-hour window prioritizes functional/security defects and this accessibility work needs a dedicated keyboard and assistive-technology test pass.
- **H-15:** Defer H-15 because it is a cosmetic label issue that does not block custody or account workflows.

## Known Issues (for README)

- **H-08 — Match-preview form state:** Returning to the report form from the match preview may lose browser/file-input state, so recheck every field and reselect photos before submission; next sprint: implement explicit snapshot/restore and non-file fallback behavior.
- **H-09 — Admin navbar at 1024px:** At around 1024px, admin navigation may clip or feel crowded, so use a wider viewport or the mobile/responsive navigation when available; next sprint: redesign the breakpoint layout and run responsive regression tests.
- **H-10 — Account dropdown/logout:** The account dropdown and logout interaction can occasionally be inconvenient or inconsistent, so reload the page and use direct navigation/settings if the menu closes unexpectedly; next sprint: improve toggle, focus/Escape, and dropdown positioning behavior.
- **H-11 — Ownership challenge storage:** Ownership challenge answers are stored in plaintext in the database, so do not enter real secrets or sensitive information in challenge answers; next sprint: migrate to a protected verification representation.
- **H-12 — API 404 message:** An unknown JSON/API route may say that the match-check endpoint was not found even when that is unrelated, so use the HTTP status and application logs to identify the actual route; next sprint: return route-specific JSON 404 responses.
- **H-13 — Claims list performance:** `/claims` and related dashboards may slow down with large claim/chat datasets, so filter and use smaller result sets where possible; next sprint: measure plans and optimize correlated queries/indexes.
- **H-14 — Keyboard/accessibility:** Match dialogs and account menus may not fully support focus trapping or all keyboard expectations, so use Tab/Escape and avoid relying on mouse-only interaction; next sprint: add complete dialog/menu semantics and an accessibility test pass.
- **H-15 — Guest-style ticket label:** The custody terminal may show `Ticket #G-` for non-guest claims, so treat the number as the claim identifier rather than a guest indicator; next sprint: render a role-neutral claim/ticket identifier.
