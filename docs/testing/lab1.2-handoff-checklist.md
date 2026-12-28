# Lab 1.1 & Lab 1.2 Handoff Checklist

This checklist gives Janel (and teammates) exact local commands to reproduce the Lab 1.2 test suite (**60 tests: 27 unit + 33 route**), what passed in `@db-verifier` Phase 2 + follow-up verification (`daba53a`), and every **human-only** deliverable that cannot be invented or completed by automated agents.

> [!WARNING]
> **Do NOT merge bundled PR #64 (`82e339b`) and also apply the split PRs.** Follow [pr-split-plan.md](pr-split-plan.md) cleanly from `main` (`90b312b`).

## 1. Exact Local Commands (Windows PowerShell)

Use a **disposable local MySQL/MariaDB database named `campus_system_test`** on `127.0.0.1` (never port `3306` dev data or production Supabase).

```powershell
# 1. Create local .env.test from the sanitized template (NEVER commit .env.test)
Copy-Item .env.test.example .env.test
# Edit .env.test: set DB_HOST=127.0.0.1, DB_PORT=3328 (your disposable test port),
# DB_USER=hanap_tester, DB_PASSWORD=<local test-only password>, DB_NAME=campus_system_test.
# Confirm NO DATABASE_URL / SUPABASE_DB_URL / POSTGRES_URL is set.

# 2. Verify .env.test is ignored and .env.test.example is tracked
git check-ignore -v .env.test
git ls-files .env.test.example

# 3. Install locked dependencies
npm ci

# 4. Run guarded test DB reset (drops/rebuilds ONLY campus_system_test)
node tests/setup/run-test-db.js

# 5. Run the automated suite TWICE in succession (Step 10 determinism check)
npx vitest run --reporter=verbose 2>&1 | Tee-Object -FilePath docs/testing/vitest-run-1.log
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

npx vitest run --reporter=verbose 2>&1 | Tee-Object -FilePath docs/testing/vitest-run-2.log
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# 6. Smoke-check server startup (server.js separated from app.js)
# Run in one shell or stop cleanly after probing:
npm start
# In another shell: Invoke-RestMethod http://localhost:3000/health  -> expect { status: "ok" }
```

### Legacy Offline Script Drift Notes

Before updating them in PR 9 (`test/automated-suite-lab1.2`), expect these pre-existing scripts to flag outdated assumptions:
- `tests/test_google_oauth.js:459` passes `req.query.next` (H-03 logout now reads `req.body?.next`).
- `tests/test_system_audit_fixes.js:493` expects `/logout?next=` (`views/pages/403.ejs` now posts a CSRF-protected form to `/logout`).
- `tests/test_system_audit_fixes.js:798` expects old `403` CSRF on unauthenticated `/api/assistant/chat` (H-06 now returns `401 AUTH_REQUIRED`).
- `tests/test_system_audit_fixes.js:858` posts to `/login` without `_csrf` (fails now that `bc9b2033` removes `'/login'` from `CSRF_EXEMPT`).
- `tests/test_overhaul_fixes.js` `testHandoverCompletion()` expects pre-H-01 confirmation without checkboxes and pre-H-05 `status IN ('pending', 'escalated')` SQL strings.

## 2. Automated Verification Summary (Final — Verified Locally at `daba53a`, Post-Merge Retest Pending)

| Check | Status | Verified Result / SHA |
|---|---|---|
| Integrated verbose Vitest Run 1 (post-`daba53a`) | PASS | `2 passed (2)`, **`60 passed (60)`**, `6.80s`, exit `0` (`13:13:50`) |
| Integrated verbose Vitest Run 2 (independent DB reset, post-`daba53a`) | PASS | `2 passed (2)`, **`60 passed (60)`**, `6.61s`, exit `0` (`13:13:58`) |
| H-11 schema widening + double-run migration idempotency + 1/4/5 `hanap-scrypt-v1` round-trip + malformed hash rejection | PASS | `e938b3c2`+`8991d7ef`+`c4cea359` (`4901fad`+`daba53a`+`818e83c`); Run 1 updated `4` (`201–204`, whitespace `205` skipped), Run 2 updated `0` (2 `SELECT`s only); `113`/`465`/`581` B, round-trip `100/100/100`, zero plaintext leak; `#207` single-string & `#208` mixed malformed hashes cleanly rejected |
| H-01 handover verification (`422` missing boxes, valid release, ineligible guard) | PASS *(schema gaps noted)* | `c4cea359` (`818e83c`); Vitest + Edge CDP (`[false, false]`, `form="confirmHandoverForm"`, `checkValidity()=false`, `_csrf` present, Reject independent) |
| H-04 2-connection confirm-vs-reject race & rollback | PASS | `c4cea359` (`818e83c`); barrier lock (`301`/`3010`) single winner + `audit_logs` (`302`) & `claim_messages` (`303`) trigger rollbacks clean |
| H-05 2-connection stale status update, `approved -> escalated -> handover`, & `action='returned'` | PASS | `c4cea359`+`8991d7ef` (`818e83c`+`daba53a`); stale Order A (`304`) & Order B (`305`) + rollback (`306`) + E2E (`307`) + `action='returned'` (`308`: `302`, `claim='returned'`, `item='returned'`, `2` msgs, `2` audits) + fresh-process `autoMigrate` (`2` ENUM `ALTER`s run 1, `0` run 2) |
| H-03 `GET /logout` `405`, missing-CSRF `POST /logout` `403`, valid `POST /logout` `302`, `/login` CSRF `403` | PASS | `bc9b2033` (`15ab177`); Vitest + Edge CDP (`Escape` closes `#userMenuDropdown`, `aria-expanded="false"`, focus returns to `#userMenuBtn`, POST logout -> `/login`) |
| H-02 `> 5 MB` upload local rejection, safe draft recovery, temp cleanup | PASS *(staging `413` pending)* | `bc9b2033`+`c4cea359`; Vitest + Edge CDP confirmed `"Each photo must be 5 MB or smaller."` with safe draft restored (`item_name`, `location`, `description`) |
| H-06 expired assistant session `401 AUTH_REQUIRED` + authenticated CSRF still enforced | PASS | `bc9b2033` (`15ab177`); Vitest + Edge CDP (`"Please sign in to use the HANAP assistant."`, single `Sign In` link, zero raw CSRF copy) |
| Mutations `M1` / `M2` / `M3` red runs + green restoration | PASS | `9d588bd` (zero file overlap with `daba53a`); `M1` `4 failed \| 56 passed`, `M2` `1 failed \| 59 passed`, `M3` `1 failed \| 59 passed`; each reverted green `60/60` (`mutation-v2-clean-check.log`: `60/60`, `6.83s`) — see [mutation-check.md](mutation-check.md) |
| `node server.js` startup + `GET /health` `200 { status: "ok" }` | PASS | `9d588bd`; `Environment: test` |
| Headless Edge CDP UI smoke checks | PASS | `phase2-edge-h01-handover.png`, `phase2-edge-h02-draft-recovery.png`, `phase2-edge-h06-expired-assistant.png` |
| Cleanup | PASS | Main repo `projectHanap` clean at `90b312b`; disposable MariaDB PIDs `3600` & `7876` (`127.0.0.1:3328`) shut down cleanly |

## 3. Human-Only Items Still Required (Not Completed by Agents)

- [ ] **Split-PR creation & review:** Create clean branches/PRs from `main` (`90b312b`) per [pr-split-plan.md](pr-split-plan.md), close/supersede bundled PR #64, and merge in dependency order.
- [ ] **15-minute live walkthrough (Lab 1.2 Step 12):** Rehearse [step-12-walkthrough.md](step-12-walkthrough.md) aloud and update any outdated mutation target/count lines to match final `@db-verifier` results. (Automated agents cannot conduct the human oral presentation or record presenter Q&A.)
- [ ] **35-minute counterpart repository source inspection:** Record actual counterpart **repository URL**, **inspected commit SHA**, **actual duration**, **author identity**, and **reader / inspector / recorder / moderator names** in [campus-lost-found-inspection-report.md](campus-lost-found-inspection-report.md) (or rename to the requested `docs/testing/inspection-report.md` if required by rubric). *(Current PR #64 report cites `https://github.com/Syph5000/campus-lost-and-found.git` @ `f8f25e1af75508feb0dfab3e5b7d6aad6346593b` with author/role names and actual duration still unrecorded — confirm human inspection actually took place and exchange reports with that group.)*
- [ ] **GitHub Issue drafts / filing:** Open tracked GitHub issues for remaining open/deferred items (`H-07` login enumeration pre-prod blocker, `DEF-001` upstream staging 413 check, `DEF-004` mobile admin nav, `DEF-005` / `H-10` / `H-14` `#userMenuDropdown` Escape key, `H-12`, `H-13`, `DEF-006` / `H-15` `#G-` ticket prefix).
- [ ] **Peer check cold verification on updated sheet:** Re-run cold checks on updated `test-cases.md` (especially `TC-089` contradiction correction, `TC-102` Escape gap, and `TC-028`/`TC-030`/`TC-036` `303`/`422` statuses) and record real tester identities, test accounts, browsers, OS, and dates.
- [ ] **SRS / AI-log reconciliation:** Decide whether to add explicit Must/Should priorities (and address `FR-01`, `NFR-01`, `NFR-02`, AI Assistant, and 404 requirements) in [REQUIREMENTS.md](../REQUIREMENTS.md), resolve `HANAP_System_Test_Cases.csv` unquoted commas, and link any numbered AI-assisted development log.
- [x] **Evidence folder naming decision (Option A applied):** Renamed PR #64's plural `docs/evidences/` → singular `docs/evidence/` (all 70 files preserved via `git mv`, zero deleted, zero broken links). *(Still verify any external Google Sheet or README links referencing the old plural path.)*
- [ ] **External staging check for `DEF-001` / `H-02`:** Test an oversized (`5,242,881 B`) photo upload through the deployed Vercel/reverse-proxy staging URL to document real upstream `413` behavior.
- [ ] **Post-merge retests on merged `main`:** After each split PR merges to `main`, retest its cases (`TC-031`/`090`, `TC-033`/`096`, `TC-063`/`094`, `TC-066`/`097` mobile, `TC-086`/`098`, `TC-089`, `TC-091`, `TC-092`, `TC-093`, `TC-099`), update defect statuses from `Verified locally at [SHA], post-merge retest pending` to `Fixed (<merge SHA>)`, update test cases to `Pass (retest)`, and list remaining deferred items in `README.md` Known Issues (Lab 16).
- [ ] **Google Sheet sync:** Update the external Google Sheet manually (not touched by agents) to reconcile `TC-089` (`PASS` -> `FAIL` / pending post-merge retest), `TC-102` (`Partial`), and defect ID cross-refs.
- [ ] **DB backup & `H-11` production migration rehearsal:** Back up production/staging DB before widening columns to `TEXT` and running `migrations/hashOwnershipAnswers.js` (twice, confirming 2nd run is a no-op).
- [ ] **Vercel serverless smoke check:** Confirm `api/` serverless entry still imports `app.js` cleanly after the `server.js` split (PR 1).
