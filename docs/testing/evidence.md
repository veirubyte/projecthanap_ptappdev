# Final Laboratory 2 — Automated Tests and Code Inspection

## Audit Header

| Field | Value |
|---|---|
| Project | Project HANAP — CCIT 106 |
| Repository | `C:\Project\HANAP Final\projecthanap_ptappdev` |
| Branch | `test/automated-suite` |
| Date | 2026-12-27 |
| Verified By | Automated repository audit |

This audit was read-only except for creating this report. No application code, tests, or existing logs were changed.

## Deliverables Checklist

Status meanings: **Applied** = verified present and matching; **Partial** = present but with a documented gap; **Missing** = requested evidence/artifact not found.

| # | Requirement | Status | File / Evidence Path | Notes / Proof |
|---|---|---|---|---|
| 1.1 | Branch | Partial | Git: `test/automated-suite` | Current branch has the requested name. Local `main` is at a different commit and does **not** contain the current `HEAD` (`git merge-base --is-ancestor HEAD main` returned false). GitHub PR/merge state was not checked. |
| 1.2 | Packages and scripts | Applied | `package.json` | `vitest`, `supertest`, and `dotenv` are in `devDependencies`; scripts are `"test": "vitest run"`, `"test:watch": "vitest"`, and `"start": "node server.js"`. |
| 1.3 | App export and server entry | Applied | `app.js`, `server.js` | `app.js` exports `app` and has no `app.listen(...)`. `server.js` derives a validated port from `process.env.PORT || 3000` and starts the app with `app.listen(PORT, ...)`. |
| 1.4 | Health endpoint | Applied | `app.js` | `GET /health` is defined as `res.json({ status: 'ok' })`. This was verified from source; no separate live HTTP probe was performed during this audit. |
| 2 | Pure validation module and expected messages | Applied | `lib/validation.js` | Exports `CATEGORIES`, `validateItemReport`, and `validateClaim`; imports no app/database modules. It returns `{ valid, errors, value }`. Verified messages include `Choose whether you lost or found the item, then try again.`, `Please fill in all required fields.`, `Proof of ownership details are required.`, and `Your answer must be 500 characters or fewer.` Unknown report categories are normalized to `Other`; an invalid `report_type` has the exact error above. |
| 3.1 | Test environment ignore rule | Applied | `.gitignore`, `.env.test` | `.env.test` exists and `git check-ignore` confirms it is ignored. `.env.test` itself is not tracked. |
| 3.2 | Committed blank-password example | Partial | Expected `.env.test.example`; actual `env.test.example` | `.env.test.example` is missing. Root `env.test.example` is tracked, but its `DB_PASSWORD` is the nonblank placeholder `your-local-password`; its `DB_NAME` is `hanap_test`, not the reset script's `campus_system_test`. |
| 3.3 | Vitest test DB configuration | Applied | `vitest.config.js` | Loads `.env.test`; sets `fileParallelism: false`; configures `globalSetup: ['./tests/setup/reset-test-db.js']`. |
| 3.4 | Reset guard and deterministic seed | Applied | `tests/setup/reset-test-db.js`, `db/schema.sql` | Refuses to run unless `DB_NAME === 'campus_system_test'`. Applies the test schema, hashes `test-password`, seeds five accounts (two students, staff, admin, guest), and seeds item IDs 7 and 12. The schema drops/recreates tables in the guarded test database. |
| 4 | Login and CSRF helper | Applied | `tests/helpers/session.js`, `app.js`, `config/security.js` | Exports `csrfFrom` and `loginAs`. `csrfFrom` reads the real hidden `name="_csrf"` field; `loginAs` fetches `/login`, includes `_csrf` in the login POST, and preserves the session with a Supertest agent. `app.js` installs `csrfTokenInjector` and runs `csrfProtection` for non-exempt unsafe requests; the item-report POST is not in the CSRF exemption list. CSRF is not globally disabled. |
| 5 | Validation unit tests (10+ and 4-value boundaries) | Applied | `tests/validation.test.js`, `docs/testing-Lab1point2/step-08-validation-tests.log` | 19 passing test cases. Boundary values for claim proof are 0, 1, 500, and 501 characters (below required non-empty minimum, exact minimum, exact maximum, and one above maximum). Also verifies empty and whitespace-only item names, trimming, `ñ`/apostrophe, missing body, enum error, and ownership challenge validation. The module has no 5-character item-name minimum; its claim-proof minimum is non-empty. |
| 6.1 | Route tests (6+ and required cases) | Applied | `tests/routes.test.js`, latest `docs/testing-Lab1point2/step-09-route-tests.log`; prior full-suite log: `docs/testing/vitest-output.log` | 12 passing route cases, including five seeded-account cases. Coverage includes authenticated dashboard access (`TC-018`), valid/invalid report POSTs (`TC-028`, `TC-030`), anonymous redirect (`TC-042`), cross-account delete (`TC-042`), non-admin refusal (`TC-066`), and an authenticated protected POST without a CSRF token rejected with 403 (`TC-CSRF`). The full-suite log predates this added case. |
| 6.2 | Route test DB pool cleanup | Missing | `tests/routes.test.js` | No `afterAll` hook or pool close is present in this test file. |
| 7.1 | Main test-run log | Partial | `docs/testing/test-run.txt`, `docs/testing/vitest-output.log`, `docs/testing-Lab1point2/step-09-route-tests.log` | The full-suite logs show 2 files / 30 tests passed on 2026-12-27, before the new CSRF case. The targeted route suite was rerun on 2026-12-28 and passed 1 file / 12 tests; the full suite has not been rerun since that addition. |
| 7.2 | Reset DB log at requested path | Partial | Expected `docs/testing/reset-db.log`; actual `docs/testing-Lab1point2/step-06-reset-db.log` | Requested path is missing. Alternate file exists (37 bytes) but contains only dotenv's environment-injection line; it does not record the reset command's exit code or seed summary. |
| 7.3 | Mutation check document and logs | Applied | `docs/testing/mutation-check.md`; `docs/testing/mutation-m1.log`, `mutation-m2.log`, `mutation-m3.log` | The report documents all three mutations, named failing tests, and restoration. Captured summaries: M1 3 failed / 27 passed; M2 1 failed / 29 passed; M3 5 failed / 25 passed. Source checks show no mutation marker remains and the normal full suite passes. Screenshot placeholders exist in the mutation report, but no screenshot image files were found under `docs/testing/`. M1/M2 used equivalent existing guards because the handout's exact minimum-length and SQL forms were absent. |
| 7.4 | Step 12 walkthrough | Applied | `docs/testing/step-12-walkthrough.md` | Exact Step 12 filename is present; it covers the item-report routes/model, timing, security/testing links, questions, and observation-only future notes. Alternate `docs/testing/walkthrough-script.md` is absent. |
| 7.5 | Inspection report (a–j / 1–10) | Missing | Expected `docs/testing/inspection-report.md` | No matching inspection report or checklist/severity summary/recommendation was found in this repository's `docs/` tree. Counterpart repository report exchange cannot be verified here. |
| 8 | Ignored `.log` / `.txt` evidence | Applied | `.gitignore`; `docs/testing/` | `.env.test` is ignored. `docs/testing/test-run.txt`, `vitest-output.log`, and `mutation-m1.log` through `mutation-m3.log` are **not** ignored; no `git add -f` is needed for them. |

## Test Suite Summary

Full-suite evidence predates the added CSRF route case:

| Evidence | Result |
|---|---|
| `docs/testing/vitest-output.log` | `Test Files 2 passed (2)`; `Tests 30 passed (30)`; duration 12.75 s; recorded 2026-12-27 15:03:25 |
| `docs/testing/test-run.txt` | `Test Files 2 passed (2)`; `Tests 30 passed (30)`; older log recorded 2026-12-27 11:35 |
| `docs/testing-Lab1point2/step-08-validation-tests.log` | 1 test file passed; 19 tests passed |
| `docs/testing-Lab1point2/step-09-route-tests.log` | Rerun 2026-12-28: 1 test file passed; 12 tests passed, including `TC-CSRF` |

The earlier full suite contained 19 validation and 11 route cases. After adding `TC-CSRF`, the route suite passed all 12 cases; the validation suite and complete suite were not rerun.

## Mutation Check Summary

| Mutation | Deliberate change observed in log | Named failing test(s) | Red-run count | Restoration evidence |
|---|---|---|---|---|
| M1 — validation | `validateClaim` required-proof condition changed to `else if (false)`; requested numeric length comparison was not present | `TC-035/036 proof length 0 is 1 character below the minimum`; `TC-036 uses the lost-report proof error for empty lost-report proof`; `TC-035/036 uses the ownership proof error for empty general proof` | 3 failed / 27 passed | `docs/testing/mutation-check.md`; current `lib/validation.js` has the normal `else if (!proof)` condition; no false-condition marker remains. |
| M2 — ownership | Delete controller ownership guard changed to `if (false)`; requested SQL `WHERE id = ? AND user_id = ?` was not present | `TC-042 student cannot delete another user report` | 1 failed / 29 passed | `docs/testing/mutation-check.md`; current `controllers/itemController.js` has the owner/admin guard; no false-condition marker remains. |
| M3 — role protection | `/admin/dashboard` `requireAdmin` middleware replaced with pass-through middleware | Seeded non-admin cases for s1, s2, staff1, and guest1; `TC-066 non-admin is refused access to the admin dashboard` | 5 failed / 25 passed | `docs/testing/mutation-check.md`; current `routes/itemRoutes.js` again uses `requireAdmin`; no pass-through mutation remains. |

Logs: `docs/testing/mutation-m1.log`, `docs/testing/mutation-m2.log`, and `docs/testing/mutation-m3.log`. Final normal suite evidence is green (2 files / 30 tests passed).
