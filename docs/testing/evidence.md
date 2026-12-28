# Final Laboratory 2 — Automated Tests and Verification Evidence

## Audit & Verification Header

| Field | Value |
|---|---|
| Project | Project HANAP — CCIT 106 |
| Main repo revision verified | `main` at `b1ae0b2` (Merge PR `#87` — Week 13 & Lab 1.2 a11y `44→0`, focus rings, inclusive copy, Node `>=20` engine; tested head `9f8bb1c`). Historical `M1`–`M3` mutations ran on `3f5f52cac4f164c02c810f1ba349ff69c16444f9` (PR `#85`). |
| PR #64 historical base commit | `82e339b61bbd5b880c2daa1cb4a28bd1990f62e6` (closed as superseded by split PRs `#65`–`#75`) |
| Isolated verification environment | Isolated test worktree of `9f8bb1c` (merged as PR `#87` `b1ae0b2`) in `[isolated test directory]` (remote DB URL env vars cleared); Node `v24.18.0` |
| Test database | MariaDB `10.4.32-MariaDB` (local loopback, `STRICT_TRANS_TABLES`), DB `campus_system_test` *(shut down cleanly after run)* |
| Date | 2026-12-28 |
| Verified by | Automated isolated runner (baseline double run, mutations `M1`–`M3`, `/health` probe, CSS check) + read-only rubric/Week 13/inspection auditor |

> [!IMPORTANT]
> **Current `main` (`b1ae0b2`, tested commit `9f8bb1c`) double-run verification:** Two consecutive verbose runs of `npm test -- --reporter=verbose` passed **`Test Files 3 passed (3), Tests 66 passed (66)`** (`27` `tests/validation.test.js` + `37` `tests/routes.test.js` + `2` `tests/photoUpload.test.js`): **Run 1** `7.29s` (Start `18:47:53`, exit `0`) and **Run 2** `7.37s` (Start `18:48:01`, exit `0`). Both runs are captured verbatim (UTF-8, no BOM, 0 ANSI, redacted path) in [test-run.txt](test-run.txt), with Run 2 in [vitest-output.log](vitest-output.log). The previous 61-test `550875e` run referenced by Lab 1.1 docs is preserved verbatim at [test-run-550875e.txt](test-run-550875e.txt).

## Merged PRs on `main` (`3f5f52c`)

| PR | Branch / Scope | Merge SHA | Summary |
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
| `#76` | `docs/post-merge-retest-and-walkthrough` | `a929a84` | Post-merge `550875e` retest, `DEF-006` evidence, walkthrough, and issue drafts |
| `#78` | Lab 1.1 manual tests & triage | `bfd1059` | Reconciled Lab 1.1 manual cases, retests, and both triage exercises *(untouched)* |
| `#79` | Lab 1.1 requirement evidence | `b8b68ff` | Five requirement checks and both Lab 1.1 main runs *(untouched)* |
| `#80` | `DEF-001` draft recovery | `fc220b2` | Keep report drafts after oversized uploads + `tests/photoUpload.test.js` (2 unit tests) |
| `#81` | `DEF-014` sign-in feedback | `8aaa8cb` | Consistent feedback for unsuccessful logins + 1 route test |
| `#82` | `DEF-013` API JSON 404 | `40bd2bf` | Return JSON on missing API routes + 1 route test |
| `#83` | `DEF-010` match menu focus | `2c761bf` | Keep match dialog focus inside and restore it on close |
| `#84` | `H-13` latest claim message | `0a68412` | Select the latest claim message consistently + 1 route test |
| `#85` | Lab 1.1 six targeted retests | `3f5f52c` | Recorded six targeted retests and reconciled defect outcomes *(untouched)* |
| `#86` | Lab 1.2 evidence refresh | `00a96be` | Refreshed 66-test runs, portable mutation evidence, and `inspection-report.md` path |
| `#87` | `fix/w13-a11y-inclusive-engines` | `b1ae0b2` | Resolved `axe-core` `44 → 0` violations, focus rings (`2/4 → 4/4 PASS`), inclusive copy, Unicode `tokenizeMatchText()`, and `package.json` `engines.node >=20.0.0` (`9162904` + `9f8bb1c`) |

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
| 5 | Unit tests (10+ & 4-value boundaries) | Verified (`3f5f52c`) | `tests/validation.test.js`: **27 passing** (`validateItemReport` 10, `validateClaim` 9 with `0`/`1`/`500`/`501`, `services/answerMatch.js` 8 with 1/4/5 `hanap-scrypt-v1` lengths `113`/`465`/`581`); plus `tests/photoUpload.test.js`: **2 passing** (`DEF-001`) |
| 6.1 | Route tests (6+ & exact statuses) | Verified (`3f5f52c`) | `tests/routes.test.js`: **37 passing**, zero loose multi-status arrays (`303` valid report, `422` blank `item_name` & empty claim proof, `302` anon, `403` student `/admin/dashboard`, `403` missing CSRF, `TC-042` isolated read + delete denial, all 7 `H-*` regressions, plus `DEF-006`, `DEF-014`, `DEF-013`, `H-13`) |
| 6.2 | Route test DB pool cleanup | Verified (`3f5f52c`) | `db.end()` in `afterAll` — both Vitest runs exited cleanly without hanging (`7.31s`, `7.37s`) |
| 7.1 | Step 10 two verbose test runs | Verified (`9f8bb1c` / PR `#87` `b1ae0b2`) | Run 1: `3 passed (3)`, **`66 passed (66)`**, `7.29s`, exit `0` (`18:47:53`). Run 2: `3 passed (3)`, **`66 passed (66)`**, `7.37s`, exit `0` (`18:48:01`). Recorded in [test-run.txt](test-run.txt) & [vitest-output.log](vitest-output.log). *(Historical 61-test `550875e` archive preserved at [test-run-550875e.txt](test-run-550875e.txt).)* |
| 7.2 | Reset DB log | Partial | Existing `docs/testing/reset-db.log` holds PR #64's 3-line summary (`RESET_EXIT_CODE=0`); live reset verified cleanly via `globalSetup` during both `9f8bb1c` runs |
| 7.3 | Mutation check (`M1`–`M3`) | Verified (`3f5f52c`) | All 3 caught & reverted green `66/66` — see [mutation-check.md](mutation-check.md) (`M1`: `4 failed \| 62 passed`; `M2`: `1 failed \| 65 passed`; `M3`: `1 failed \| 65 passed`) with portable logs & red PNGs *(mutated guard logic untouched by PR `#87`; only `tokenizeMatchText()` changed in `controllers/itemController.js`)* |
| 7.4 | Step 12 walkthrough script | Present (needs human rehearsal) | [step-12-walkthrough.md](step-12-walkthrough.md) — updated to **`9f8bb1c` / PR `#87` `b1ae0b2`** `66`-test suite & `M1`–`M3` `3f5f52c` mutation results |
| 7.5 | 35-min counterpart source inspection | Static checklist complete *(live session unconfirmed)* | [inspection-report.md](inspection-report.md) preserves `IN-01..IN-05` (`f8f25e1`, `0/2/2/1`, `Accept after fixes`) verbatim, adds the verified 10-item checklist matrix (`a`–`j`: **`3` Checked — no issues (`b, e, f`) · `7` Defect found (`a, c, d, g, h, i, j`)**), notes live-session fields are unconfirmed/not fabricated, and keeps the counterpart `IN-01..IN-08` tracker cross-reference transparent. Open GitHub issues **`#62` (`PH-01`)** and **`#63` (`PH-02`)** are now labeled **`inspection`** (alongside `enhancement`). |
| 8 | Logs not ignored by `.gitignore` & `engines` | Applied (`b1ae0b2`) | `.env.test` ignored; `docs/testing/*.log` and `test-run.txt` are not ignored; `package.json` now declares `"engines": { "node": ">=20.0.0" }` (PR `#87` `9162904`) |

## Phase 1 Baseline Failures vs. Phase 2 Integrated Verification

| Area | Phase 1 Baseline (`82e339b`) | Phase 2 Integrated (`9d588bd`) | Status |
|---|---|---|---|
| Step 10 Vitest ×2 | `2 files, 30 tests` (loose arrays masked `302` vs `303`/`422`) | `9f8bb1c` (PR `#87` `b1ae0b2`) Run 1: **`66/66` (`7.29s`, exit `0`)**; Run 2: **`66/66` (`7.37s`, exit `0`)** | Verified at `9f8bb1c` ([test-run.txt](test-run.txt)) |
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

## Week 13 Accessibility, Heuristic Evaluation & Inclusive Review Status (2026-12-28)

All Week 13 deliverables are now packaged and linked in-repository:
- **Nielsen Heuristic Evaluation (8 pts):** [heuristic-evaluation.md](heuristic-evaluation.md) — **`HE-01`–`HE-10`** on `Syph5000/campus-lost-and-found` @ `f8f25e1af75508feb0dfab3e5b7d6aad6346593b` (`0` Catastrophe · `3` Major · `7` Minor · `0` Cosmetic).
- **Accessibility Audit (11 pts: 6 manual + 5 before/after):** [accessibility-audit.md](accessibility-audit.md) — `axe-core` **`4.14.1`** across all 9 live routes (`HTTP 200`, incl. `/items/new`): **BEFORE (`00a96be`): 8 rules, 25 entries, 44 nodes (10C / 29S / 5M)** → **AFTER (`9f8bb1c`, PR `#87` `b1ae0b2`): 0 rules, 0 entries, 0 nodes**. Includes all 4 manual checks (**Keyboard Tab**, **Focus Visibility `2/4 → 4/4 PASS`**, **200% Zoom Reflow `0px` overflow PASS**, **Greyscale `30` text-bearing badges PASS**) with both `before-*.png` and `after-*.png` screenshots (`docs/testing-Lab1point2/screenshots/a11y/`) and raw JSON ([a11y/axe-before.json](a11y/axe-before.json), [a11y/axe-after.json](a11y/axe-after.json)). *(Keyboard check was automated headless stop inspection; no spoken screen-reader run claimed.)*
- **Gender-Fair & Inclusive Interface Review (4 pts):** [inclusive-interface-review.md](inclusive-interface-review.md) — exact scope (29 EJS templates + JS/controllers/middleware/services/schema/seed), `"What Already Passes"`, full 29-row findings table, and `"Changes Applied & Recorded (PR #87 b1ae0b2)"` distinguishing implemented fixes (`9162904`/`9f8bb1c`) from optional future items.
- **Prior partial keyboard/focus-return evidence (preserved untouched):** `docs/evidence/TC-102-keyboard-retest.txt` and `TC-102*.png/.jpg`.
- **Focus-outline resolution (`focus:outline-none`):** PR `#87` (`9162904`) replaced bare `focus:outline-none` on `#lens-trigger`, password toggles (`register.ejs`, `forgotPassword.ejs`), and dashboard feed controls (`dashboard.ejs`) with explicit `focus-visible` outlines/rings — verified **`4/4 PASS`** in [accessibility-audit.md](accessibility-audit.md).

## Portable Evidence Locations (In-Repository)

- **Current `main` `b1ae0b2` (tested `9f8bb1c`) automated test runs (66/66 ×2):** [test-run.txt](test-run.txt) (both consecutive runs, UTF-8, no BOM, 0 ANSI) and [vitest-output.log](vitest-output.log) (Run 2).
- **Week 13 Evaluation & Audit Reports:** [heuristic-evaluation.md](heuristic-evaluation.md) (`HE-01`–`HE-10`), [accessibility-audit.md](accessibility-audit.md) (`axe-core` `44 → 0` + 4 manual checks), [inclusive-interface-review.md](inclusive-interface-review.md) (29 findings + PR `#87` changes).
- **Week 13 Raw `axe-core` JSON & Before/After Screenshots:** [a11y/axe-before.json](a11y/axe-before.json), [a11y/axe-after.json](a11y/axe-after.json), `docs/testing-Lab1point2/screenshots/a11y/` ([before-01-keyboard.png](../testing-Lab1point2/screenshots/a11y/before-01-keyboard.png), [after-01-keyboard.png](../testing-Lab1point2/screenshots/a11y/after-01-keyboard.png), [before-02-focus-outline.png](../testing-Lab1point2/screenshots/a11y/before-02-focus-outline.png), [after-02-focus-outline.png](../testing-Lab1point2/screenshots/a11y/after-02-focus-outline.png), [before-03-zoom200.png](../testing-Lab1point2/screenshots/a11y/before-03-zoom200.png), [after-03-zoom200.png](../testing-Lab1point2/screenshots/a11y/after-03-zoom200.png), [before-04-greyscale.png](../testing-Lab1point2/screenshots/a11y/before-04-greyscale.png), [after-04-greyscale.png](../testing-Lab1point2/screenshots/a11y/after-04-greyscale.png)).
- **Mutation check logs & red PNGs (`3f5f52c`, 66-test suite; guard logic untouched by PR `#87`):** [mutation-m1.log](mutation-m1.log), [mutation-m1-reverted.log](mutation-m1-reverted.log), [mutation-m2.log](mutation-m2.log), [mutation-m2-reverted.log](mutation-m2-reverted.log), [mutation-m3.log](mutation-m3.log), [mutation-m3-reverted.log](mutation-m3-reverted.log), [mutation-m1-red.png](../testing-Lab1point2/screenshots/mutation-m1-red.png), [mutation-m2-red.png](../testing-Lab1point2/screenshots/mutation-m2-red.png), [mutation-m3-red.png](../testing-Lab1point2/screenshots/mutation-m3-red.png).
- **Counterpart source inspection report (exact path, `a`–`j` checklist verified):** [inspection-report.md](inspection-report.md).
- **Preserved historical 61-test `550875e` archive & Lab 1.1 logs (untouched):** [test-run-550875e.txt](test-run-550875e.txt), `docs/testing/lab11-retest.txt`, `docs/evidence/lab11-final-run1.txt`, `docs/evidence/lab11-final-run2.txt`, `docs/evidence/lab11-main-run1.txt`, `docs/evidence/lab11-main-run2.txt`.
- **Preserved historical 30-test mutation screenshots:** `docs/testing-Lab1point2/screenshots/` (`mutation-check m*.png`, `routes-test*.png`, `validation-test*.png`).
- **DEF-006 screenshots & Lab 1.1 evidence folder:** `docs/evidence/DEF-006-retest-fixed.png`, `docs/evidence/DEF-006-retest-student-terminal.png` (alongside `DEF-006-nonguest-g-prefix.png`).
