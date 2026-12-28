# SOURCE CODE INSPECTION REPORT

Repository inspected: https://github.com/Syph5000/campus-lost-and-found.git          Commit: f8f25e1af75508feb0dfab3e5b7d6aad6346593b
Branch inspected: origin/test/automated-suite (detached, not merged)
Module(s): app.js; config; controllers; db/schema.sql; middleware; models; routes; scripts/create-admin.js; utils; views; tests; docs/testing
Date: 2026-12-27                     Duration: 35 minutes (planned; actual duration not recorded)
Author (their group): Not identified in repository (latest commit author: ridurant-admin)
Reader / Inspector / Recorder / Moderator: Not recorded in repository

| Finding | Location (file:line) | Checklist item | Severity | Description | Evidence |
| --- | --- | --- | --- | --- | --- |
| IN-01 | routes/items.js:27; controllers/itemController.js:279 | d | Major | Any logged-in user can invoke the delete handler for a claimed or returned report. The route requires login but does not require an administrator; the handler checks only the report status, not the caller's role or ownership. | `router.post('/items/:id/delete', requireLogin, items.remove);`; `DELETABLE_STATUSES` is `['claimed', 'returned']` (config/constants.js:5). |
| IN-02 | routes/claims.js:9; docs/testing/test-cases.md:14 | d, j | Major | The Must requirement FR-06 allows the reporter or an administrator to approve or reject claims, but both decision routes require an administrator. A reporter therefore cannot perform the required review. The branch's test record also documents this failure. | `FR-06 \| Reporter or admin can review and approve or reject`; routes use `requireRole('admin')`; TC-16 records reporter review as failed (test-cases.md:65). |
| IN-03 | docs/testing/ai-assisted-development-log.md:7-13; docs/testing/automated-suite.md:24-30 | i | Minor | AI assistance is attributed to broad features and test-case IDs, but the log does not identify the affected files or code sections; it explicitly leaves some related commits pending. The automated suite documents only a limited set of report, validation, edit-access, and admin-dashboard checks, so section-level coverage of the AI-assisted code cannot be verified. | Log says the dashboard's “exact commit” is pending and lists features rather than code locations; automated coverage table names only the listed subsets. |
| IN-04 | docs/testing/test-cases.md:3-20 | j | Minor | The requirements matrix maps requirement IDs to test cases, but provides no code file or symbol references. The report also states that requirement IDs and priorities await independent review. This leaves the requested requirement-to-code-to-test trace incomplete. | Matrix columns are `Req.`, `Requirement`, `Priority`, and `Test cases`; its source note says IDs and priorities are “pending independent review.” |
| IN-05 | models/userModel.js:19; models/claimModel.js:60,85,100 | g | Trivial | The exported helpers `existsByStudentIdOrEmail`, `listForAdmin`, `countByStatus`, and `listRecent` have no callers in the inspected repository. | Repository search found only their definitions/exports; no call sites. |

Summary: Critical 0 · Major 2 · Minor 2 · Trivial 1
Recommendation: Accept after fixes

---

## Audit Notes (Appended — 2026-12-28)

> The original report above (`IN-01..IN-05`, commit `f8f25e1af75508feb0dfab3e5b7d6aad6346593b`, `0 Critical / 2 Major / 2 Minor / 1 Trivial`, `Accept after fixes`) is preserved verbatim after moving from `docs/testing/campus-lost-found-inspection-report.md` to `docs/testing/inspection-report.md`. No live-session duration, author identity, or Reader/Inspector/Recorder/Moderator names were invented or filled in.

### Checklist Items `a`–`j` Explicit Coverage Status

| Item | Area | Status in Report Above |
|---|---|---|
| `a` | Parameterized SQL | Not explicitly recorded as "Checked — no issues" (pending human/author confirmation) |
| `b` | Escaped output | Not explicitly recorded as "Checked — no issues" (pending human/author confirmation) |
| `c` | Server-side validation | Not explicitly recorded as "Checked — no issues" (pending human/author confirmation) |
| `d` | Role / ownership checks | Covered by findings `IN-01`, `IN-02` |
| `e` | Error handling | Not explicitly recorded as "Checked — no issues" (pending human/author confirmation) |
| `f` | Secrets in source / history | Not explicitly recorded as "Checked — no issues" (pending human/author confirmation) |
| `g` | Naming / dead code | Covered by finding `IN-05` |
| `h` | Focused functions | Not explicitly recorded as "Checked — no issues" (pending human/author confirmation) |
| `i` | AI-generated code coverage | Covered by finding `IN-03` |
| `j` | Requirement-to-code-to-test traceability | Covered by findings `IN-02`, `IN-04` |

### Counterpart Repository Cross-Check (Read-Only, 2026-12-28)

- **Discrepancy noted — human reconciliation required:** This repository preserves the **5-finding** report above (`IN-01..IN-05`, `0 Critical / 2 Major / 2 Minor / 1 Trivial`). By contrast, the counterpart repository's `docs/testing/inspection-tracker.md` (`Syph5000/campus-lost-and-found`) records receiving an **8-finding** report (`IN-01..IN-08`, `0 Critical / 1 Major / 3 Minor / 4 Trivial`, listing Janel Laynes as author, Eloreta Jake Roi for all four roles, and 35 min duration), while explicitly noting *"Delivery and a live inspection session remain unconfirmed."* Their GitHub issues `#33`–`#40` (`IN-01`–`IN-08`) are **closed** and labeled `inspection`. Do not overwrite `IN-01..IN-05` or finalize roles/duration until confirmed by the team.
- **Counterpart's outgoing report on Project HANAP (`90b312bcc4dbc6f71cca49c91b85c6cd40d588b5`, 27 Dec 2026):** Static Codex review recommending `Accept after fixes` (`0 Critical / 1 Major (PH-01) / 1 Minor (PH-02) / 0 Trivial`), noting *"No live session was verified. Duration, counterpart author, reader, inspector, recorder and moderator remain unconfirmed."*
- **Project HANAP GitHub issues for counterpart findings:** Open issues `#62` (`PH-01`) and `#63` (`PH-02`) are currently labeled **`enhancement`**, not `inspection` (re-label manually on GitHub if required by rubric).
