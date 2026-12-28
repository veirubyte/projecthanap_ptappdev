# Round 1 Critique to Change Table (Lab 1.4)

- **Repository:** `https://github.com/veirubyte/projecthanap_ptappdev` (`main` at `32698e1`, PR `#91`)
- **Counterpart source received:** `Syph5000/campus-lost-and-found`, `docs/testing/inspection-report.md` (static review on commit `90b312bcc4dbc6f71cca49c91b85c6cd40d588b5`, dated 2026-12-27; recommendation: **Accept after fixes**; totals: **0 Critical, 1 Major, 1 Minor, 0 Trivial**)
- **Round 2 code freeze status:** Lab 4 Step 7 freeze active. Fix Critical and P1 items only; non-blocking items not changed are documented with technical reasons below and listed in [`../../README.md#15-known-limitations`](../../README.md#15-known-limitations).

---

## 1. Round 1 Critique Items Received

| Critique | Raised in Round 1 | Issue | What changed | Evidence |
| --- | --- | --- | --- | --- |
| **PH-01** (Major, Checklist `j - Requirements`, `FR-06`) | Lost-item report flow and `item_reports` table do not collect a separate user-entered estimated loss date (`docs/REQUIREMENTS.md:43`). | [`#62`](https://github.com/veirubyte/projecthanap_ptappdev/issues/62) (Open; labels: `enhancement`, `inspection`) | **Not changed** (Round 2 code freeze). Lost-item reports currently record the automatic submission timestamp (`date_reported`), which also drives catalog filtering and 60-day archiving. Adding a separate `estimated_loss_date` field end-to-end requires coordinated schema migrations across both MySQL (`db/schema.sql`, `migrations/autoMigrate.js`, `project_hanap (4).sql`) and production Supabase PostgreSQL (`supabase_schema.sql`), plus updates across `views/pages/reportItem.ejs`, `views/pages/editReport.ejs`, `views/pages/postDetail.ejs`, `lib/validation.js`, `controllers/itemController.js`, `models/itemReportModel.js`, `tests/setup/reset-test-db.js`, and automated tests. Because `PH-01` is Major (not Critical or P1) and carries dual-database migration risk before the Week 18 rematch, it is deferred to post-rematch v2. | [`../../README.md#15-known-limitations`](../../README.md#15-known-limitations). Verified at `32698e1`: `views/pages/reportItem.ejs:120,132,152,182`, `controllers/itemController.js:546-635`, `lib/validation.js:16-85`, `models/itemReportModel.js:139-146`, `db/schema.sql:152`, `supabase_schema.sql:163`. |
| **PH-02** (Minor, Checklist `h - Function scope`) | `showDashboard` spans 135 lines (lines `275-409` at `90b312b`; lines `344-478` at `32698e1`), combining XHR partial rendering, parallel aggregation queries, and full-page rendering. | [`#63`](https://github.com/veirubyte/projecthanap_ptappdev/issues/63) (Open; labels: `enhancement`, `inspection`) | **Not changed** (Round 2 code freeze). `PH-02` is a Minor maintainability and readability finding with zero functional, security, or user-facing defect. Splitting `showDashboard` into helper functions before the rematch would introduce unnecessary regression risk to EJS view locals, `req.xhr` partial filtering (`line 375`), parallel `Promise.all` queries (`lines 394-452`), or auth redirects with no behavioral benefit. Deferred to post-rematch refactoring. | [`../../README.md#15-known-limitations`](../../README.md#15-known-limitations). Verified at `32698e1`: `controllers/itemController.js:344-478` (`showNewReportForm` begins at line `480`). |

---

## 2. Excluded Clarification Question and Counterpart Round 2 Check

These entries are recorded for transparency and are **excluded from the defect total**:

1. **README test-count clarification question (from counterpart `docs/testing/inspection-report.md`):**
   - *Question:* "Which run supports the 61 passing cases in `README.md:212`? The README groups them into four suites while `package.json:9` invokes eleven scripts."
   - *Response:* That wording in `README.md` Section 5 and Section 10 was left over from an earlier test harness. `package.json` now runs `"test": "vitest run"` across 3 Vitest test files (`tests/validation.test.js`, `tests/routes.test.js`, and `tests/photoUpload.test.js`). The previous 61-test Vitest archive is preserved verbatim in [`../testing/test-run-550875e.txt`](../testing/test-run-550875e.txt). The latest authoritative suite passes **`66/66`** tests across two consecutive runs in [`../testing/test-run.txt`](../testing/test-run.txt) (commit `a3decd3`, merged to `main` via PR `#90` `ca9c90a`). `README.md` Section 5 and Section 10 have been updated on this branch to match `66/66` Vitest.
2. **Counterpart Round 2 critique draft check (`Syph5000/campus-lost-and-found`, `docs/round2/critique-draft.md`):**
   - Read-only inspection confirmed the counterpart group's `docs/round2/critique-draft.md` contained **0 completed Round 2 findings** against Project HANAP. All six entries (`R2-01` to `R2-06`) read `"Not tested."`, and the `"Round 1 fixes re-checked"` field read `"Not reached before the deadline"`. No additional `PH-*` or `R2-*` critique items were received.

*(Related outgoing reference: Project HANAP's Round 1 inspection of the counterpart repository is preserved in [`../testing/inspection-report.md`](../testing/inspection-report.md), and the Round 2 live re-check and findings appear in [`critique-draft.md`](critique-draft.md).)*

---

## 3. Defect-Closure and Main-Branch Green Confirmation

Verified directly against [`../testing/defect-log.md`](../testing/defect-log.md) and [`../testing/test-run.txt`](../testing/test-run.txt):

| Measure | Count / Result | Reference |
| --- | --- | --- |
| Logged defects (`DEF-001` to `DEF-014`) | **14 Fixed / 0 Open / 0 Deferred** | [`../testing/defect-log.md`](../testing/defect-log.md) |
| Severity breakdown (manual log) | 3 Critical, 5 Major, 6 Minor, 0 Trivial (all Fixed) | [`../testing/defect-log.md`](../testing/defect-log.md) |
| Priority breakdown (manual log) | 5 P1, 3 P2, 6 P3, 0 P4 (all Fixed; `DEF-001` escalated to P1 in triage is also Fixed) | [`../testing/triage.md`](../testing/triage.md) |
| Open Critical / P1 defects | **0** | [`../testing/defect-log.md`](../testing/defect-log.md) |
| Open GitHub inspection issues | **2** (`#62` `PH-01` Major, `#63` `PH-02` Minor; neither is Critical or P1) | Section 1 above |
| Automated regression suite (`main` via PR `#90` `ca9c90a`) | **`66/66` Vitest passing** x2 consecutive runs (exit `0`; `3` test files) | [`../testing/test-run.txt`](../testing/test-run.txt), [`../testing/vitest-output.log`](../testing/vitest-output.log) |

- Run 1 (`a3decd3`, `npm test -- --reporter=verbose`): `Test Files 3 passed (3) | Tests 66 passed (66) | Duration 10.99s | Exit 0`.
- Run 2 (`a3decd3`, `npm test -- --reporter=verbose`): `Test Files 3 passed (3) | Tests 66 passed (66) | Duration 9.70s | Exit 0`.
- Breakdown: `27` in `tests/validation.test.js` + `37` in `tests/routes.test.js` + `2` in `tests/photoUpload.test.js`.
