# Final Laboratory 2 — Automated Tests and Verification Evidence

## Audit & Verification Header

| Field | Value |
|---|---|
| Project | Project HANAP — CCIT 106 |
| Main repo baseline (untouched) | `main` at `90b312bcc4dbc6f71cca49c91b85c6cd40d588b5` (Merge PR #60 `fix/final-qa-combined`) |
| PR #64 base commit | `82e339b61bbd5b880c2daa1cb4a28bd1990f62e6` |
| Disposable integration stack | `scratch/swarm-verify/integrated` (`daba53a`, 0 merge conflicts; `npm ci` exit `0`, 238 packages) |
| Test database | MariaDB `10.4.32` at `127.0.0.1:3328` (`STRICT_TRANS_TABLES`), DB `campus_system_test`, scoped user `hanap_tester@127.0.0.1` *(shut down cleanly after run; Phase 2 PID `3600`, follow-up PID `7876`)* |
| Date | 2026-12-28 |
| Verified by | `@db-verifier` (Phase 1 baseline + Phase 2 integration/DB/race/CDP/mutation runs) |

> [!IMPORTANT]
> **Post-merge `main` (`550875e`) update:** PRs `#65`–`#75` are all merged into `main` (`550875e1b3241378184bdc25c9491a176ad576bc`) and bundled PR `#64` is closed as superseded. The true post-merge retest directly on `git archive 550875e` passed **`Test Files 2 passed (2), Tests 61 passed (61)` (`11.72s`, exit `0`, Start `13:47:05`)** — captured verbatim in [test-run.txt](test-run.txt) and [vitest-output.log](vitest-output.log).

## Merged PRs on `main` (`550875e`)

| PR | Branch | Merge SHA | Summary |
|---:|---|---|---|
| `#65` | `chore/app-server-validation` | `f58d804` | `server.js` split, `/health`, test-DB guard, `.env.test.example`, `lib/validation.js` |
| `#66` | `fix/H-11-hash-ownership-answers` | `626ae2d` | `TEXT` widening, `'returned'` ENUM parity, `looksLikeCorruptedHashValue()`, answer withholding |
| `#67` | `fix/H-01-handover-verification` | `ee7a400` | Form-associated unchecked verification checkboxes, server-side `422` & receipt check |
| `#68` | `fix/H-04-atomic-handover` | `de418ae` | Transactions & unified `FOR UPDATE` lock order in handover confirm/reject |
| `#69` | `fix/H-03-post-csrf-logout` | `abdffeb` | CSRF-protected `POST /logout` (`GET` `405`), `/login` CSRF, `#userMenuDropdown` Escape |
| `#70` | `fix/H-05-atomic-claim-escalation` | `b934d5b` | Atomic conditional claim escalation & `approved -> escalated -> handover` |
| `#71` | `fix/DEF-001-upload-draft-recovery` | `3fb73b2` | Safe upload draft recovery, temp cleanup, `303`/`422` PRG report contract |
| `#72` | `fix/DEF-002-assistant-auth-expiry` | `eb69da6` | Consistent `401 AUTH_REQUIRED` on expired assistant sessions |
| `#73` | `test/automated-suite-lab1.2` | `8fffe68` | Vitest/Supertest automated suite (27 unit + 33 route pre-`DEF-006`) |
| `#74` | `docs/lab1.1-1.2-testing-evidence` | `ecb59eb` | Reconciled Lab 1.1 & 1.2 docs + 70 files in singular `docs/evidence/` |
| `#75` | `fix/DEF-006-ticket-prefix` | `550875e` | Role-appropriate handover ticket prefixes (`#G-` guest-only, `#S-` student) + regression test (61st test) |

## Cherry-Picked Unmerged Branch SHAs (Historical Pre-Merge Trace, Base: `82e339b`)

| Swarm Branch | Source SHA | Integration Cherry-Pick | Scope |
|---|---|---|---|
| `fix/pr64-schema-crypto` | `e938b3c2fc6105e7d8311a249c33ba94dacdee56` + `8991d7ef72c6cb5f85b245cfd3f81dc4ba639ec9` | `4901fad` + `daba53a` | `H-11` schema widening (`TEXT`), `'returned'` ENUM parity in `db/schema.sql` & `autoMigrate.js`, idempotent `hashOwnershipAnswers.js` (`looksLikeCorruptedHashValue`), `answerMatch.js` docs |
| `fix/pr64-auth-upload-setup` | `bc9b203376fd53fc589d1aad2ed98a9b5e29ca05` | `15ab177` | `H-03` logout + `/login` removed from `CSRF_EXEMPT`, `H-02` upload audit, `H-06` assistant trailing-slash 401, `.env.test.example`, `.gitignore`, `config/db.js`, `package.json`/`nodemon.json`, minimal `#userMenuDropdown` Escape handler |
| `fix/pr64-handover-claims` | `c4cea3594ca4297f37fce118bc28761964a15704` | `818e83c` | `H-01` handover verification (`422`), `H-04` transactions & `FOR UPDATE`, `H-05` conditional escalation & `approved -> escalated -> handover`, `H-11` answer isolation, Lab 1.2 `303`/`422` report & claim contracts |
| `fix/pr64-tests-lab2` | `dcb7f286055b5256ce1928a36982107f28702b49` | `9d588bd` | `vitest.config.js`, `lib/validation.js`, guarded `reset-test-db.js`/`run-test-db.js`, `session.js`, 27 unit + 33 route tests |

## Lab 1.2 Deliverables Checklist (Reconciled Against Phase 2 Integrated Stack)

| # | Requirement | Status | Proof / Path |
|---|---|---|---|
| 1.1 | Clean split branches (not bundled PR #64) | Planned | [pr-split-plan.md](pr-split-plan.md) — 4 swarm branches verified locally; split PRs from `main` `90b312b` pending human PR creation |
| 1.2 | Packages & scripts | Verified locally (`bc9b2033`) | `package.json` (`start="node server.js"`, `dev="nodemon server.js"`, `test="vitest run"`, `test:watch="vitest"`), `nodemon.json` watches `server.js`; `npm ci` exit `0` (238 packages) |
| 1.3 | `app.js` export & `server.js` entry | Verified locally (`9d588bd`) | `app.js` exports Express without `listen()`; `node server.js` listens cleanly on `PORT` (`Environment: test`); `api/index.js` preserved |
| 1.4 | Health endpoint | Verified locally (`9d588bd`) | `GET /health` returned exact `200 { status: "ok" }` both in `routes.test.js` and live `node server.js` probe |
| 2 | Pure validation module | Verified locally (`dcb7f286`) | `lib/validation.js` (no app/DB imports), exact error strings, rejects non-string/null/array types; minimum proof check at line `104` |
| 3.1 | `.env.test` ignored | Verified locally (`bc9b2033`) | `git check-ignore -v .env.test` confirmed ignored; `.env.test` untracked |
| 3.2 | Sanitized `.env.test.example` tracked | Verified locally (`bc9b2033`) | `.gitignore` adds `!.env.example` and `!.env.test.example` after final `.env*` rule; blank `DB_PASSWORD=`, `DB_NAME=campus_system_test`, `DB_HOST=127.0.0.1`, blank `SESSION_SECRET=` |
| 3.3 | Vitest test DB config | Verified locally (`dcb7f286`) | `vitest.config.js` loads `.env.test` exclusively, `include: ['tests/**/*.test.js']`, `fileParallelism: false`, `globalSetup: ['./tests/setup/reset-test-db.js']` |
| 3.4 | Guarded reset & deterministic seed | Verified locally (`dcb7f286`) | Rejects remote URLs, postgres `DB_CLIENT`, non-loopback `DB_HOST`, or `DB_NAME !== 'campus_system_test'`, and checks `SELECT DATABASE() === 'campus_system_test'` before child-first drops; seeds `s1`, `s2`, `staff1`, `admin1`, `guest1`, `s3`, items `7`/`12`/`20–27`, claims `101–107` |
| 4 | Login & CSRF helper | Verified locally (`dcb7f286`) | `tests/helpers/session.js` extracts real `_csrf` from `/login` and target forms; `/login` removed from `CSRF_EXEMPT` (`bc9b2033`), so missing-CSRF `POST /login` returns exact `403` |
| 5 | Unit tests (10+ & 4-value boundaries) | Verified locally (`daba53a`) | `tests/validation.test.js`: **27 passing** (`validateItemReport` 10, `validateClaim` 9 with `0`/`1`/`500`/`501`, `services/answerMatch.js` 8 with 1/4/5 `hanap-scrypt-v1` lengths `113`/`465`/`581`) |
| 6.1 | Route tests (6+ & exact statuses) | Verified locally (`daba53a`) | `tests/routes.test.js`: **33 passing**, zero loose multi-status arrays (`303` valid report, `422` blank `item_name` & empty claim proof, `302` anon, `403` student `/admin/dashboard`, `403` missing CSRF, `TC-042` isolated read + delete denial, plus all 7 `H-*` regressions) |
| 6.2 | Route test DB pool cleanup | Verified locally (`dcb7f286`) | `db.end()` in `afterAll` — both Vitest runs exited cleanly without hanging (`6.80s`, `6.61s` after `daba53a`) |
| 7.1 | Step 10 two verbose test runs | Verified locally (`daba53a`) | Post-`daba53a` Run 1: `2 passed (2)`, **`60 passed (60)`**, `6.80s`, exit `0` (`13:13:50`). Run 2: `2 passed (2)`, **`60 passed (60)`**, `6.61s`, exit `0` (`13:13:58`). *(Earlier pre-`daba53a` `9d588bd` runs also passed `60/60`: `6.90s`, `6.65s`; superseded PR #64 `docs/testing/vitest-output.log` held 30 tests.)* |
| 7.2 | Reset DB log | Partial (PR #64 vs Phase 2) | Existing `docs/testing/reset-db.log` holds PR #64's 3-line summary (`RESET_EXIT_CODE=0`); refresh when merging PR 9/10 |
| 7.3 | Mutation check (`M1`–`M3`) | Verified locally (`9d588bd`) | All 3 caught & reverted green — see [mutation-check.md](mutation-check.md) (`M1`: 4 failed/56 passed; `M2`: 1 failed/59 passed; `M3`: 1 failed/59 passed) |
| 7.4 | Step 12 walkthrough script | Present (needs human rehearsal) | [step-12-walkthrough.md](step-12-walkthrough.md) — update its 30-test mutation references to 60-test results before oral walkthrough |
| 7.5 | 35-min counterpart source inspection | **Human verification pending** | [campus-lost-found-inspection-report.md](campus-lost-found-inspection-report.md) exists (cites `Syph5000/campus-lost-and-found` @ `f8f25e1`), but author identity, reader/inspector/recorder/moderator names, and actual duration are unrecorded — see [lab1.2-handoff-checklist.md](lab1.2-handoff-checklist.md) |
| 8 | Logs not ignored by `.gitignore` | Applied | `.env.test` ignored; `docs/testing/*.log` and `test-run.txt` are not ignored |

## Phase 1 Baseline Failures vs. Phase 2 Integrated Verification

| Area | Phase 1 Baseline (`82e339b`) | Phase 2 Integrated (`9d588bd`) | Status |
|---|---|---|---|
| Step 10 Vitest ×2 | `2 files, 30 tests` (loose arrays masked `302` vs `303`/`422`) | Post-`daba53a` Run 1: **`60/60` (`6.80s`, exit `0`)**; Run 2: **`60/60` (`6.61s`, exit `0`)** | Verified locally at `daba53a`, post-merge retest pending |
| Lab 1.2 `POST /items/report` | Valid `302` (not `303`); blank `item_name` `302` (not `422`) | Valid exact `303` `/dashboard`; blank `item_name` exact `422` + retained safe values, `0` inserts | Verified locally at `818e83c`/`9d588bd`, post-merge retest pending |
| `/login` CSRF | `POST /login` w/o `_csrf` returned `302 /dashboard` (exempt) | `POST /login` w/o `_csrf` returns exact `403` | Verified locally at `15ab177`/`9d588bd`, post-merge retest pending |
| `H-01` (`TC-089`) | Controls outside `<form>`; `peer_meetup` claim `#104` queue/detail mismatch (`false` vs `true`) | `form="confirmHandoverForm"`, unchecked `[false, false]`, `checkValidity()=false`, missing box/receipt exact `422` zero writes, queue/detail reconciled | Verified locally at `818e83c`/`9d588bd`, post-merge retest pending |
| `H-02` (`TC-090`/`DEF-001`) | `5,242,881 B` -> `302` error, `0` rows, `0` temp files | Same + Edge CDP confirmed `"Each photo must be 5 MB or smaller."` with safe draft fields restored (`item_name`, `location`, `description`). **Upstream Vercel `413` (~4.5 MB) stays staging-only.** | Verified locally at `15ab177`/`9d588bd` (staging `413` pending) |
| `H-03` (`TC-091`) | `GET /logout` `405`, missing-CSRF `POST` `403`, valid `POST` `302` | Confirmed in Vitest + Edge CDP (`#userMenuDropdown` Escape closes, `aria-expanded="false"`, focus returns to `#userMenuBtn`, POST logout -> `/login`, `/dashboard` -> `/login?next=%2Fdashboard`) | Verified locally at `15ab177`/`9d588bd`, post-merge retest pending |
| `H-04` (`TC-092`) | Single-process `Promise.all` confirm vs reject (1 winner) | 2-conn barrier lock (`301`, competing `3010`): `conn2` waited on `FOR UPDATE`, 1 winner (`confirm` `302` msg, `reject` `302` error), `claim=approved`, `item=claimed`, `3010=rejected`, `1` msg, `1` audit. DB triggers on `audit_logs` (`302`) and `claim_messages` (`303`) rolled back cleanly (`pending`/`active`, `0` msgs, `0` audits). | Verified locally at `818e83c`/`9d588bd`, post-merge retest pending |
| `H-05` (`TC-093`) | `approved` claim `#103` overwritten to `rejected`; `approved -> escalated -> handover` failed (`"Item 22 is no longer active for custody handover."`) | 2-conn stale `expected_status` Order A (`304`: kept `approved`/`claimed`) & Order B (`305`: kept `rejected`/`active`), zero side effects. Msg trigger rollback (`306`: `pending`/`active`, `0`/`0`). `approved -> escalated -> handover` (`307`): `claim=approved`, `item=claimed`, `3` msgs, `3` audits. **Follow-up `daba53a`:** `action='returned'` (`308`) now returns `302 /claims/308?msg=Claim%20has%20been%20updated%3A%20returned.` (`claim='returned'`, `item='returned'`, `2` msgs, `2` audits). | Verified locally at `818e83c`+`daba53a`, post-merge retest pending |
| `H-06` (`TC-094`/`DEF-002`) | Unauth `POST /api/assistant/chat` -> `401 AUTH_REQUIRED` | Confirmed in Vitest (auth no-CSRF `403`, auth valid-CSRF `200` `source: 'guide'`, external AI stubbed) + Edge CDP (`"Please sign in to use the HANAP assistant."`, single `Sign In` link, zero raw CSRF copy) | Verified locally at `15ab177`/`9d588bd`, post-merge retest pending |
| `H-11` (`TC-099`) | `varchar(500)` threw `ER_DATA_TOO_LONG` (`1406`) on 5 `hanap-scrypt-v1` hashes (`581` B); secret copied verbatim into `claims.proof_details` & `claim_messages.message` | `db/schema.sql`, `project_hanap (4).sql`, `supabase_schema.sql` all `TEXT` (and include `'returned'`). Legacy `varchar(500)` -> `autoMigrate` -> `hashOwnershipAnswers` Run 1 updated `4` (`201–204`, whitespace `205` skipped); Run 2 updated `0` (2 `SELECT`s only). Fresh-process `autoMigrate.js` added `'returned'` ENUMs on run 1 (`2` ENUM `ALTER`s; `0` on run 2). Exact `113`/`465`/`581` B, round-trip `100/100/100`, mixed hash preserved, zero plaintext leakage. **Follow-up `daba53a`:** single-string `#207` (`hanap-scrypt-v1$deadbeef$trunc`) and mixed-array `#208` both cleanly refused with zero hash fragments leaked. | Verified locally at `4901fad`+`daba53a`+`818e83c`, post-merge retest pending |

## Resolved Follow-Up Findings & Remaining Open Gaps

### Resolved in Follow-Up Commit `8991d7ef` (`daba53a`)
1. **`action='returned'` ENUM parity (was `errno 1265` on claim `308`):** Fixed by adding `'returned'` to `claims.status` and `item_reports.status` ENUMs in `db/schema.sql:92,151` and idempotently in `migrations/autoMigrate.js` (`project_hanap (4).sql:73,132` and `supabase_schema.sql` already included `'returned'`). Re-verified on strict MariaDB `10.4.32`.
2. **Malformed/truncated single-string hash rejection:** `migrations/hashOwnershipAnswers.js` replaced `looksLikeCorruptedHashedArray()` with `looksLikeCorruptedHashValue()`, cleanly rejecting both single-string `#207` and mixed-array `#208` with zero hash fragments leaked.

### Remaining Open Gaps (Honest Record)
1. **`H-01` schema gaps (documented, not widened):** (a) `claims` has no ID document/number, custody desk log ref, or structured per-box `verify_*` officer/timestamp columns; (b) `peer_meetup` guest/escalated claims have no `custody_received_at` intake path (`acceptItemCustody` covers `security_desk` found items only).
2. **Note on `autoMigrate()` in-process caching:** Repeat in-process calls skip via module-level `isMigrated` (confirmed via fresh-process test `integrated-v3-automigrate-enum.log`).
3. **Legacy offline test drift:** `tests/test_google_oauth.js:459`, `tests/test_system_audit_fixes.js:493,798,858`, and `tests/test_overhaul_fixes.js` (`testHandoverCompletion()`) carry outdated pre-fix expectations (update in PR 9).
4. **External/staging-only:** Upstream Vercel/proxy HTTP `413` (`DEF-001` / `H-02`), `api/` serverless import check, and `H-11` production backup/migration rehearsal.

## Phase 2 Log & Screenshot Locations (Disposable Scratch / Brain Artifacts)

- **Logs (`C:\Users\Zien\.gemini\antigravity\brain\bab41da8-16bf-4598-8ef1-203608c4587f\scratch\swarm-verify\logs\`):**
  `baseline-h11-leak.log`, `baseline-npm-ci.log`, `baseline-repro.log`, `baseline-vitest.log`, `integrated-npm-ci.log`, `integrated-vitest-run1.log`, `integrated-vitest-run2.log`, `integrated-migrations-parity.log`, `integrated-h04-h05-races.log`, `integrated-edge-cdp.log`, `integrated-edge-h06-h02.log`, `integrated-server-start.log`, `integrated-server-h06h02.log`, `integrated-v2-h04-h05-races.log`, `integrated-v2-vitest-run1.log`, `integrated-v2-vitest-run2.log`, `integrated-v2-migrations-parity.log`, `integrated-v3-automigrate-enum.log`, `mutation-m1.log`, `mutation-m1-reverted.log`, `mutation-m2.log`, `mutation-m2-reverted.log`, `mutation-m3.log`, `mutation-m3-reverted.log`, `mutation-v2-clean-check.log`, `mutation-summary.json`.
- **Screenshots (`C:\Users\Zien\.gemini\antigravity\brain\7b105fd2-5ef3-492b-959b-15fa3f84f697\`):**
  `phase2-edge-h01-handover.png`, `phase2-edge-h02-draft-recovery.png`, `phase2-edge-h06-expired-assistant.png`, `mutation-m1-output.png`, `mutation-m2-output.png`, `mutation-m3-output.png`.
- **Post-merge `main` `550875e` log & screenshots:** `post-merge-main-550875e-npm-ci.log`, `post-merge-main-550875e-vitest.log` (saved in repo as [test-run.txt](test-run.txt) and [vitest-output.log](vitest-output.log)); `DEF-006-retest-fixed.png` and `DEF-006-retest-student-terminal.png` copied into `docs/evidence/` (now **72** files total in `docs/evidence/`).
- **Note:** `docs/testing/test-run.txt` and `docs/testing/vitest-output.log` now hold the **post-merge `main` `550875e` 61/61** run (`11.72s`, exit `0`, `0` ANSI escapes). Earlier pre-merge 60-test runs (`integrated-v2-vitest-run1.log` `6.80s` & `run2.log` `6.61s` at `daba53a`) and mutation logs (`mutation-m{1,2,3}.log` at `9d588bd`) remain archived above and in `docs/testing/`.
