# Lab Activity Deliverables Guide

This README sits at `docs/README.md` so GitHub renders it automatically whenever you open the `docs/` folder. Use the tables below to jump straight to every required Markdown file, test log, JSON report, and screenshot folder for **Week 13**, **Final Laboratory 1.1**, **Final Laboratory 1.2** (CCIT 106, Laboratory Task 5), **Final Laboratory 1.3** (Laboratory Task 6), and **Final Laboratory 1.4** (Laboratory Task 7).

**Repository:** `https://github.com/veirubyte/projecthanap_ptappdev`

**Main project overview:** [`../README.md`](../README.md)

---

## Final Laboratory 1.4: Round 2 Development, UAT, and the Critique (40 pts)

| Deliverable | File / Folder | What it contains |
|---|---|---|
| Critique-to-change table (10 pts) | [`round2/critique-to-change.md`](round2/critique-to-change.md) | Exact Lab 4 p. 3 table covering all Round 1 items received from `Syph5000/campus-lost-and-found` (`PH-01` Issue `#62` Major and `PH-02` Issue `#63` Minor, both `Not changed` under Round 2 code freeze with technical reasons), transparent note on the excluded README script-count question and counterpart's empty Round 2 draft, plus defect-closure confirmation (`14 Fixed / 0 Open / 0 Deferred`, `66/66` Vitest green on `main` via PR `#90` `ca9c90a`). |
| Defect management status (8 pts) | [`testing/defect-log.md`](testing/defect-log.md), [`testing/test-run.txt`](testing/test-run.txt) | Current defect log (`14 Fixed / 0 Open / 0 Deferred`, `0` open Critical/P1), Week 14 triage ([`testing/triage.md`](testing/triage.md)), and consecutive `66/66` Vitest logs. |
| User acceptance testing (8 pts) | [`round2/uat.md`](round2/uat.md) | **Honest status: pending live unaided sessions** with 2 to 3 real intended users (no synthetic or AI-simulated sessions fabricated). Includes goal-oriented task scripts (Student/Staff and Admin/Security), anonymized `P1` to `P3` templates, and a blank summary table. |
| Round 2 critique draft (6 pts) | [`round2/critique-draft.md`](round2/critique-draft.md) | Clean Round 2 critique of `Syph5000/campus-lost-and-found` (`df85629` and live Render URL): `IN-01` to `IN-08` and `HE-01` to `HE-10` re-checks, 10 five-part findings (`R2-01` to `R2-10`: `0` Critical, `5` Major, `4` Minor, `1` Trivial), passing controls, redacted 40-request safe probe log, and scope note. |
| Round 2 counterpart screenshots | [`round2/screenshots/`](round2/screenshots/) | 5 live HTTPS PNGs (`r2-01-portal.png` to `r2-05-csrf-403.png`) supporting `critique-draft.md`. |
| Sprint review and rehearsal (5 pts + 3 pts readiness) | [`round2/sprint-review.md`](round2/sprint-review.md) | 15-minute agenda (`3/3/4/2/2/1` min) populated with verified Week 11 to 17 facts, honest pending UAT status, known issues and top rematch risk, live demo pick, plus the Step 12 rehearsal checklist. Known issues are updated in [`../README.md#15-known-limitations`](../README.md#15-known-limitations). |

*Peer evaluations are submitted individually and privately to the instructor and are never stored in this repository.*

---

## Final Laboratory 1.3: Deployment, Documentation, and Turnover (50 pts)

| Deliverable | File / Folder | What it contains |
|---|---|---|
| Pre-deployment audit (5 pts) | [`deployment/audit.txt`](deployment/audit.txt) | Redacted 230-commit secret scan summary (0 real secrets, 0 committed `.env*`), `npm audit --audit-level=high` (`0 high, 0 critical`, 2 dev-only moderate) and `--omit=dev` (`0 vulnerabilities`), `npm ci --omit=dev && npm start` before (`7740d83` missing `dotenv`) vs after (`a3decd3` / PR #90 `ca9c90a`: `200 {"status":"ok"}`), session restart persistence (`user_sessions`), and consecutive `66/66` Vitest summaries. |
| Post-deployment smoke test (5 pts) | [`deployment/smoke-test.md`](deployment/smoke-test.md) | Redacted live `curl` outputs (`GET /health` -> `200`, `GET /dashboard` -> `302`), 5 read-only live HTTPS browser checks linked to screenshots (noting the minor catalog thumbnail observation), and isolated `campus_system_test` mapping for mutating/authenticated checks. |
| Live smoke screenshots | [`deployment/screenshots/`](deployment/screenshots/) | 5 PNGs (`smoke-01-landing.png` to `smoke-05-guest-claim.png`). |
| System architecture (part of 4 pts) | [`architecture.md`](architecture.md) | Mermaid request-flow diagram (`Browser -> Express -> routes -> middleware -> controllers -> services / models -> DB`, plus `views` and `public`) and one concise paragraph per repository folder. |
| Database schema reference (part of 4 pts) | [`schema.md`](schema.md) | Exact table-by-table documentation directly from [`../db/schema.sql`](../db/schema.sql) (12 tables, 80 columns) using `Table.column | Type | Purpose | Required | Retention`, plus PostgreSQL (`supabase_schema.sql`) parity notes. |
| Deployment record & host check (part of 4 pts) | [`deployment/deployment-record.md`](deployment/deployment-record.md) | Lab 3 p. 3 Host Check table (Vercel + Supabase PostgreSQL), Deployment Record block (`ca9c90a`, PR #90, `https://projecthanap-campus-system.vercel.app`), and exact Vercel rollback steps. |
| Operations and turnover guide (part of 4 pts) | [`deployment/turnover.md`](deployment/turnover.md) | Exact 6-section Lab 3 p. 5 template (`1. Accounts`, `2. Secrets`, `3. When it fails`, `4. Backups`, `5. Known issues` linking `README.md#15-known-limitations`, `6. Next steps`), zero secret values. |
| Task-oriented end-user guide (5 pts) | [`deployment/user-guide.md`](deployment/user-guide.md) | Second-person, present-tense, gender-fair guide organized by task across all roles, naming exact UI buttons/links, reusing verified invented-data screenshots from [`evidence/`](evidence/), plus a troubleshooting table. |
| Clean-clone test record (part of 3 pts) | [`deployment/clean-clone-test.md`](deployment/clean-clone-test.md) | Internal clean-clone rehearsal on `a3decd3` (`npm ci --omit=dev && npm start`, full `66/66` x2) plus the blank peer sign-off block pending independent group execution. |
| Latest double test logs (PR #90 / `a3decd3`) | [`testing/test-run.txt`](testing/test-run.txt), [`testing/vitest-output.log`](testing/vitest-output.log) | Two consecutive verbose `66/66` Vitest runs on `a3decd3` (`mysql2@3.27.0`, `dotenv@18.0.10`), UTF-8 no-BOM, 0 ANSI, redacted paths. |

---

## Week 13: Usability and Accessibility (23 pts)

| Deliverable | File / Folder | What it contains |
|---|---|---|
| Heuristic evaluation (8 pts) | [`testing/heuristic-evaluation.md`](testing/heuristic-evaluation.md) | 10 Nielsen heuristic findings (`HE-01` to `HE-10`) on the counterpart system (`Syph5000/campus-lost-and-found` at `f8f25e1`), with heuristic, screen, `file:line`, severity 0 to 4, evidence, and recommendation. |
| Four manual accessibility tests + automated before/after report (11 pts) | [`testing/accessibility-audit.md`](testing/accessibility-audit.md) | Live `axe-core` 4.14.1 scans before (`00a96be`: 8 rules, 44 nodes) and after (`9f8bb1c` / PR #87 `b1ae0b2`: 0 rules, 0 nodes), linked finding by finding, plus keyboard, focus visibility, 200% zoom, and greyscale results. |
| Raw `axe-core` JSON reports | [`testing/a11y/axe-before.json`](testing/a11y/axe-before.json) and [`testing/a11y/axe-after.json`](testing/a11y/axe-after.json) | Machine-readable output from all 9 audited routes. |
| Before/after accessibility screenshots | [`testing-Lab1point2/screenshots/a11y/`](testing-Lab1point2/screenshots/a11y/) | 8 PNGs (`before-01` to `before-04` and `after-01` to `after-04`). |
| Gender-fair and inclusive interface review (4 pts) | [`testing/inclusive-interface-review.md`](testing/inclusive-interface-review.md) | Review of 29 EJS templates, authored JS, backend strings, `db/schema.sql`, and seed data, including what already passes and every change recorded in PR #87. |

---

## Final Laboratory 1.1: Manual Testing and Defect Management

| Deliverable | File / Folder | What it contains |
|---|---|---|
| Manual test cases and traceability (8 + 4 pts) | [`testing/test-cases.md`](testing/test-cases.md) | Manual test cases traced to requirements across boundary, negative, security, and accessibility categories, plus AI-code references. |
| Full system test register (103 cases) | [`testing/HANAP_System_Test_Cases.csv`](testing/HANAP_System_Test_Cases.csv) | Complete workbook register synced with retest outcomes. |
| Requirement map and AI index | [`testing/requirement-map.md`](testing/requirement-map.md) | Links QA workbook cases, SRS requirements, and AI-assisted entries (`AI-01` to `AI-08`). |
| Defect log (`DEF-001` to `DEF-014`) | [`testing/defect-log.md`](testing/defect-log.md) | Defect records with severity, priority, reproduction steps, PR fixes, and retest results. |
| Triage exercise (16-hour window) | [`testing/triage.md`](testing/triage.md) | Ordered triage table with running hour totals and deferral justifications. |
| Lab 1.1 manual screenshots and retest logs | [`evidence/`](evidence/) | All Lab 1.1 screenshots (`TC-xxx-*`), browser retest notes, and final automated logs (`lab11-final-run1.txt`, `lab11-final-run2.txt`). |

---

## Final Laboratory 1.2: Automated Tests and Code Inspection

| Deliverable | File / Folder | What it contains |
|---|---|---|
| App export and test entry point | [`../app.js`](../app.js), [`../server.js`](../server.js), [`../package.json`](../package.json) | `app.js` exports the Express app without listening; `server.js` listens on `process.env.PORT`; `package.json` declares `"engines": { "node": ">=20.0.0" }`. |
| Test configuration and fixtures | [`../vitest.config.js`](../vitest.config.js), [`../.env.test.example`](../.env.test.example), [`../tests/setup/reset-test-db.js`](../tests/setup/reset-test-db.js), [`../tests/helpers/session.js`](../tests/helpers/session.js) | Isolated `campus_system_test` configuration (`.env.test` gitignored) and real session/CSRF helper. |
| Automated unit and route tests (66 tests) | [`../tests/validation.test.js`](../tests/validation.test.js), [`../tests/routes.test.js`](../tests/routes.test.js), [`../tests/photoUpload.test.js`](../tests/photoUpload.test.js) | 27 validation tests (including 0, 1, 500, 501 boundaries), 37 route tests with real CSRF, and 2 photo upload tests. |
| Verbose test output, run twice (required file) | [`testing/test-run.txt`](testing/test-run.txt) | Two consecutive verbose Vitest runs (`66/66` passed twice, exit code 0). Run 2 is also saved in [`testing/vitest-output.log`](testing/vitest-output.log). Prior 61-test archive preserved at [`testing/test-run-550875e.txt`](testing/test-run-550875e.txt). |
| Mutation check (required file) | [`testing/mutation-check.md`](testing/mutation-check.md) | Three deliberate breaks (`M1` validation, `M2` ownership, `M3` admin guard), named failing tests, reverted green runs, logs (`mutation-m{1,2,3}*.log`), and red terminal screenshots in [`testing-Lab1point2/screenshots/`](testing-Lab1point2/screenshots/). |
| Code inspection report (required file) | [`testing/inspection-report.md`](testing/inspection-report.md) | Peer inspection on `Syph5000/campus-lost-and-found` (`f8f25e1`), original `IN-01` to `IN-05` findings, verified 10-item checklist matrix (`a` to `j`), counterpart `IN-01` to `IN-08` cross-reference, and links to received issues `#62` (`PH-01`) and `#63` (`PH-02`) labeled `inspection`. |
| Consolidated Lab 1.2 evidence index | [`testing/evidence.md`](testing/evidence.md) | Summary table pointing to every Lab 1.2 and Week 13 proof artifact. |
| Lab 1.2 handoff checklist and walkthrough | [`testing/lab1.2-handoff-checklist.md`](testing/lab1.2-handoff-checklist.md), [`testing/step-12-walkthrough.md`](testing/step-12-walkthrough.md) | Submission checklist and 15-minute Step 12 walkthrough notes. |

---

## Recap Questions (Google Docs)

Per instructor direction, the written recap answers for **Lab 1.1**, **Lab 1.2**, **Lab 1.3**, and **Lab 1.4** are stored separately as Google Docs in Jake's Google Drive folder (`Jake`) inside the shared project folder:

- **`Lab 1.1 Recap`** (Answers 1 to 6 for Final Laboratory 1.1)
- **`Lab 1.2 Recap`** (Answers 1 to 6 for Final Laboratory 1.2)
- **`Lab 1.3 Recap`** (Recap answers for Final Laboratory 1.3)
- **`Lab 1.4 Recap`** (Recap answers for Final Laboratory 1.4)

*Note: Peer evaluations are submitted individually and privately to the instructor and are never stored in this repository.*

---

## Other Reference Docs in `docs/`

These files support the system itself and are not the primary Lab 1.1 / 1.2 / 1.3 grading checklists:

- [`REQUIREMENTS.md`](REQUIREMENTS.md): System requirements specification (`FR-*`, `NFR-*`).
- [`HANAP_Security_Business_Rules.md`](HANAP_Security_Business_Rules.md): Security and business rule reference.
- [`HANAP_User_Manual.md`](HANAP_User_Manual.md): Original team end-user manual (preserved).
- [`DESIGN_THEME.md`](DESIGN_THEME.md): UI architecture and styling reference.
- [`evidence.md`](evidence.md): Early blank inventory template superseded by [`testing/evidence.md`](testing/evidence.md).
- [`testing/github-issue-drafts.md`](testing/github-issue-drafts.md) and [`testing/pr-split-plan.md`](testing/pr-split-plan.md): Internal planning notes from splitting PR #64.
