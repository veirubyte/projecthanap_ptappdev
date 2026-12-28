# Lab 1.1 & Lab 1.2 Handoff Checklist

This checklist gives Janel (and teammates) exact local commands to reproduce the Lab 1.2 test suite (**66 tests on `main` `b1ae0b2` / tested commit `9f8bb1c`: 27 validation + 37 route + 2 photoUpload**), what passed in isolated verification, and every **human-only** deliverable that cannot be invented or completed by automated agents.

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

## 2. Automated Verification Summary (Current `main` @ `b1ae0b2` / tested `9f8bb1c`)

| Check | Status | Verified Result / SHA |
|---|---|---|
| Verbose Vitest Run 1 (`9f8bb1c` / PR `#87` `b1ae0b2`, `Node v24.18.0`, `MariaDB 10.4.32`) | PASS | `3 passed (3)`, **`66 passed (66)`**, `7.29s`, exit `0` (`18:47:53`) — [test-run.txt](test-run.txt) |
| Verbose Vitest Run 2 (`9f8bb1c` / PR `#87` `b1ae0b2`, independent DB reset) | PASS | `3 passed (3)`, **`66 passed (66)`**, `7.37s`, exit `0` (`18:48:01`) — [test-run.txt](test-run.txt), [vitest-output.log](vitest-output.log) |
| H-11 schema widening + double-run migration idempotency + 1/4/5 `hanap-scrypt-v1` round-trip + malformed hash rejection | PASS | `e938b3c2`+`8991d7ef`+`c4cea359` (`4901fad`+`daba53a`+`818e83c`); Run 1 updated `4` (`201–204`, whitespace `205` skipped), Run 2 updated `0` (2 `SELECT`s only); `113`/`465`/`581` B, round-trip `100/100/100`, zero plaintext leak; `#207` single-string & `#208` mixed malformed hashes cleanly rejected |
| H-01 handover verification (`422` missing boxes, valid release, ineligible guard) | PASS *(schema gaps noted)* | `c4cea359` (`818e83c`); Vitest + Edge CDP (`[false, false]`, `form="confirmHandoverForm"`, `checkValidity()=false`, `_csrf` present, Reject independent) |
| H-04 2-connection confirm-vs-reject race & rollback | PASS | `c4cea359` (`818e83c`); barrier lock (`301`/`3010`) single winner + `audit_logs` (`302`) & `claim_messages` (`303`) trigger rollbacks clean |
| H-05 2-connection stale status update, `approved -> escalated -> handover`, & `action='returned'` | PASS | `c4cea359`+`8991d7ef` (`818e83c`+`daba53a`); stale Order A (`304`) & Order B (`305`) + rollback (`306`) + E2E (`307`) + `action='returned'` (`308`: `302`, `claim='returned'`, `item='returned'`, `2` msgs, `2` audits) + fresh-process `autoMigrate` (`2` ENUM `ALTER`s run 1, `0` run 2) |
| H-03 `GET /logout` `405`, missing-CSRF `POST /logout` `403`, valid `POST /logout` `302`, `/login` CSRF `403` | PASS | `bc9b2033` (`15ab177`); Vitest + Edge CDP (`Escape` closes `#userMenuDropdown`, `aria-expanded="false"`, focus returns to `#userMenuBtn`, POST logout -> `/login`) |
| H-02 `> 5 MB` upload local rejection, safe draft recovery, temp cleanup | PASS *(staging `413` pending)* | `bc9b2033`+`c4cea359`; Vitest + Edge CDP confirmed `"Each photo must be 5 MB or smaller."` with safe draft restored (`item_name`, `location`, `description`) |
| H-06 expired assistant session `401 AUTH_REQUIRED` + authenticated CSRF still enforced | PASS | `bc9b2033` (`15ab177`); Vitest + Edge CDP (`"Please sign in to use the HANAP assistant."`, single `Sign In` link, zero raw CSRF copy) |
| Mutations `M1` / `M2` / `M3` red runs + green restoration (`3f5f52c`; guard logic untouched by PR `#87`) | PASS | `M1` `4 failed \| 62 passed (66)` (`7.07s`), `M2` `1 failed \| 65 passed (66)` (`6.95s`), `M3` `1 failed \| 65 passed (66)` (`6.74s`); each reverted green `66/66` (`7.05s`, `6.77s`, `6.83s`, exit `0`) — see [mutation-check.md](mutation-check.md) |
| `node server.js` startup + `GET /health` `200 { status: "ok" }` | PASS | `3f5f52c` / `9f8bb1c`; `app.js` exports Express without calling `listen()` |
| `axe-core` `4.14.1` automated audit (9 live routes, `HTTP 200`) | PASS | **BEFORE (`00a96be`):** 8 rules, 25 entries, 44 nodes (10C/29S/5M) → **AFTER (`9f8bb1c` / PR `#87` `b1ae0b2`):** **0 rules, 0 entries, 0 nodes** — [accessibility-audit.md](accessibility-audit.md) |
| CSS focus-outline check (`focus:outline-none` resolved in PR `#87`) | PASS (`4/4`) | Upgraded from **`2/4 PASS`** → **`4/4 PASS`** on `#lens-trigger`, password toggles, and dashboard filters (`9162904`) — [accessibility-audit.md](accessibility-audit.md) |
| `package.json` `engines` field | PASS | `"engines": { "node": ">=20.0.0" }` added in PR `#87` (`9162904`) |
| Headless Edge CDP UI smoke checks | PASS | `phase2-edge-h01-handover.png`, `phase2-edge-h02-draft-recovery.png`, `phase2-edge-h06-expired-assistant.png` |
| Cleanup | PASS | Main repo `projectHanap` clean at `90b312b`; disposable MariaDB PIDs `3600` & `7876` (`127.0.0.1:3328`) shut down cleanly |

## 3. Human-Only Items Still Required (Not Completed by Agents)

- [x] **Split-PR creation & merge:** PRs `#65`–`#76` and `#78`–`#87` merged into `main` (`b1ae0b2`), bundled PR `#64` closed as superseded.
- [ ] **15-minute live walkthrough (Lab 1.2 Step 12):** Rehearse [step-12-walkthrough.md](step-12-walkthrough.md) aloud (updated to the **`66`-test suite on `9f8bb1c` / PR `#87` `b1ae0b2`** and `M1`–`M3` `3f5f52c` mutation results).
- [ ] **35-minute counterpart repository live-session metadata:** Static checklist items **`a`–`j`** are now completely verified on `f8f25e1` in [inspection-report.md](inspection-report.md) (**`3` Checked — no issues (`b, e, f`) · `7` Defect found (`a, c, d, g, h, i, j`)**). Still human-only (do not fabricate): (a) actual live-meeting duration (currently planned 35 min only), (b) counterpart author identity, (c) Reader / Inspector / Recorder / Moderator attendance, and (d) reconcile the discrepancy between this repo's **`IN-01..IN-05` (`0/2/2/1`)** report and the counterpart tracker's **`IN-01..IN-08` (`0/1/3/4`)** record (`Syph5000/campus-lost-and-found`).
- [x] **Re-label `PH-01` / `PH-02` GitHub issues:** Open Project HANAP issues **`#62` (`PH-01`)** and **`#63` (`PH-02`)** are now labeled **`inspection`** (alongside `enhancement`).
- [x] **Week 13 accessibility, heuristic evaluation & inclusive review artifacts (23 pts):** Packaged in-repository — [heuristic-evaluation.md](heuristic-evaluation.md) (`HE-01`–`HE-10` on `f8f25e1`), [accessibility-audit.md](accessibility-audit.md) (`axe-core` `4.14.1` `44 → 0` + 4 manual checks w/ before/after PNGs & raw JSON), and [inclusive-interface-review.md](inclusive-interface-review.md) (29 findings + PR `#87` changes). *(Optional future polish: spoken screen-reader session, `"Skip to main content"` link, remaining non-axe items `#13–15, #25–27, #29`.)*
- [x] **Add `engines` field to `package.json`:** Added `"engines": { "node": ">=20.0.0" }` in PR `#87` (`9162904` / `b1ae0b2`).
- [ ] **GitHub Issue drafts / filing:** Copy-paste-ready drafts prepared in [github-issue-drafts.md](github-issue-drafts.md) for `H-07`, `DEF-001` Vercel `413`, `DEF-004` mobile, `H-14` ARIA menu, `H-12`, `H-13`, `H-01` structured ID/custody columns + `peer_meetup` intake, and legacy script/SRS/CSV chores. File them on GitHub if desired.
- [ ] **Peer check cold verification on updated sheet:** Re-run cold checks on updated `test-cases.md` (especially `TC-089` contradiction correction, `TC-102` Escape gap, and `TC-028`/`TC-030`/`TC-036` `303`/`422` statuses) and record real tester identities, test accounts, browsers, OS, and dates.
- [ ] **SRS / AI-log reconciliation:** Decide whether to add explicit Must/Should priorities (and address `FR-01`, `NFR-01`, `NFR-02`, AI Assistant, and 404 requirements) in [REQUIREMENTS.md](../REQUIREMENTS.md), resolve `HANAP_System_Test_Cases.csv` unquoted commas, and link any numbered AI-assisted development log.
- [x] **Evidence folder naming decision (Option A applied):** Renamed PR #64's plural `docs/evidences/` → singular `docs/evidence/` (all 70 files preserved via `git mv`, zero deleted, zero broken links). *(Still verify any external Google Sheet or README links referencing the old plural path.)*
- [ ] **External staging check for `DEF-001` / `H-02`:** Test an oversized (`5,242,881 B`) photo upload through the deployed Vercel/reverse-proxy staging URL to document real upstream `413` behavior.
- [ ] **Post-merge retests on merged `main`:** After each split PR merges to `main`, retest its cases (`TC-031`/`090`, `TC-033`/`096`, `TC-063`/`094`, `TC-066`/`097` mobile, `TC-086`/`098`, `TC-089`, `TC-091`, `TC-092`, `TC-093`, `TC-099`), update defect statuses from `Verified locally at [SHA], post-merge retest pending` to `Fixed (<merge SHA>)`, update test cases to `Pass (retest)`, and list remaining deferred items in `README.md` Known Issues (Lab 16).
- [ ] **Google Sheet sync:** Update the external Google Sheet manually (not touched by agents) to reconcile `TC-089` (`PASS` -> `FAIL` / pending post-merge retest), `TC-102` (`Partial`), and defect ID cross-refs.
- [ ] **DB backup & `H-11` production migration rehearsal:** Back up production/staging DB before widening columns to `TEXT` and running `migrations/hashOwnershipAnswers.js` (twice, confirming 2nd run is a no-op).
- [ ] **Vercel serverless smoke check:** Confirm `api/` serverless entry still imports `app.js` cleanly after the `server.js` split (PR 1).
