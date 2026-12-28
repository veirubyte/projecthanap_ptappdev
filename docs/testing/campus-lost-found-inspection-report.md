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
