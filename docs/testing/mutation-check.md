# Mutation Check — Project HANAP (Lab 1.2 Step 11)

Verified by `@db-verifier` in the disposable integration copy `scratch/swarm-verify/mutated` at integrated commit `9d588bd` (clean cherry-pick stack from PR #64 `82e339b`: `e938b3c2` → `4901fad`, `bc9b2033` → `15ab177`, `c4cea359` → `818e83c`, `dcb7f286` → `9d588bd`). Each mutation was applied **one at a time**, tested with `npm test` (`vitest run` against MariaDB `10.4.32` `campus_system_test`), reverted cleanly, and re-verified green before proceeding to the next mutation.

> [!NOTE]
> **Superseded PR #64 baseline note:** Earlier PR #64 logs (`docs/testing/mutation-m{1,2,3}.log` and `docs/testing-Lab1point2/screenshots/mutation-check m{1.4,2.2,3.2}.png`) reflected the older **30-test** suite (`else if (false)` / delete guard / `requireAdmin`). The table below records the **current verified 60-test Phase 2 suite** (`27` unit tests in `tests/validation.test.js` + `33` route tests in `tests/routes.test.js`) with exact `M1`–`M3` targets catching both unit and route layers where applicable.

## Summary Table (Phase 2 — 60-Test Integrated Suite at `9d588bd`)

| # | Where | Exact Mutation | Mutated Run | Named Failing Test(s) | Reverted Run | Status |
|---|---|---|---|---|---|---|
| M1 | `lib/validation.js:104` | `} else if (!proof) {` → `} else if (proof.length < 0) {` | `exit 1`; `2 failed (2)`; **`4 failed \| 56 passed (60)`**; `6.86s` | `tests/routes.test.js`: `M1 POST /items/:id/claim with empty proof returns exact 422 via shared validateClaim and inserts zero rows`<br>`tests/validation.test.js`: `TC-035/036 proof length 0 chars (min-1) is rejected`, `TC-036 returns the exact lost-report error when lost-item proof is empty or spaces`, `handles missing, null, undefined, and non-string claim proof inputs safely` | `exit 0`; `60 passed (60)`; `6.95s`; clean `git status` | **Caught** |
| M2 | `controllers/itemController.js:1006` *(claim-chat ownership guard; no `WHERE id = ? AND user_id = ?` SQL delete clause exists)* | `if (!userIsAdmin && !userIsClaimant && !userIsReporter) {` → `if (false) {` | `exit 1`; `1 failed \| 1 passed (2)`; **`1 failed \| 59 passed (60)`**; `7.28s` | `tests/routes.test.js`: `TC-042/M2 unrelated student s3 is denied seeded private claim/chat 101 with zero marker leak` | `exit 0`; `60 passed (60)`; `6.72s`; clean `git status` | **Caught** |
| M3 | `routes/itemRoutes.js:101` *(no generic `requireRole(...)` helper; uses `requireAdmin`)* | `router.get('/admin/dashboard', requireAdmin, controller.showAdminDashboard);` → `router.get('/admin/dashboard', controller.showAdminDashboard);` | `exit 1`; `1 failed \| 1 passed (2)`; **`1 failed \| 59 passed (60)`**; `6.70s` | `tests/routes.test.js`: `TC-084 signed-in student GET /admin/dashboard returns exact 403 with no admin data` | `exit 0`; `60 passed (60)`; `6.60s`; clean `git status` | **Caught** |

## Exact Diffs & Log References

### M1 — Below-minimum validation boundary (`validateClaim`)
```diff
--- a/lib/validation.js
+++ b/lib/validation.js
@@ -101,7 +101,7 @@ function validateClaim(input) {
     if (challengeQuestions.some((_, index) => !answers[index])) {
       errors.push('Please answer all verification challenge questions.');
     }
-  } else if (!proof) {
+  } else if (proof.length < 0) {
     errors.push(is_lost_report
       ? 'Please provide details about where and how you found the item.'
       : 'Proof of ownership details are required.');
```
- **Captured logs (outside repo scratch):** `C:\Users\Zien\.gemini\antigravity\brain\bab41da8-16bf-4598-8ef1-203608c4587f\scratch\swarm-verify\logs\mutation-m1.log` and `mutation-m1-reverted.log`
- **Rendered terminal screenshot (outside repo brain dir):** `C:\Users\Zien\.gemini\antigravity\brain\7b105fd2-5ef3-492b-959b-15fa3f84f697\mutation-m1-output.png`
- **Note:** Fails **both** the unit suite (`tests/validation.test.js`, 3 tests) **and** the shared-validator route test (`tests/routes.test.js:157`, 1 test).

### M2 — Cross-account claim/chat ownership guard (`GET /claims/:id`)
```diff
--- a/controllers/itemController.js
+++ b/controllers/itemController.js
@@ -1003,7 +1003,7 @@ const showClaimChat = async (req, res) => {
         const userIsClaimant = claim.claimant_id === user.id;
         const userIsReporter = claim.reporter_id === user.id;
 
-        if (!userIsAdmin && !userIsClaimant && !userIsReporter) {
+        if (false) {
             return res.redirect('/claims?error=Unauthorized to view this claim.');
         }
```
- **Captured logs (outside repo scratch):** `C:\Users\Zien\.gemini\antigravity\brain\bab41da8-16bf-4598-8ef1-203608c4587f\scratch\swarm-verify\logs\mutation-m2.log` and `mutation-m2-reverted.log`
- **Rendered terminal screenshot (outside repo brain dir):** `C:\Users\Zien\.gemini\antigravity\brain\7b105fd2-5ef3-492b-959b-15fa3f84f697\mutation-m2-output.png`
- **Note:** Fails `tests/routes.test.js:229` (`s3` must be denied seeded private claim `101` with zero private marker leak).

### M3 — Admin route protection (`GET /admin/dashboard`)
```diff
--- a/routes/itemRoutes.js
+++ b/routes/itemRoutes.js
@@ -98,7 +98,7 @@ router.post('/settings/notifications', requireAuth, controller.updateNotificatio
    ========================================================================== */
 
 router.get('/admin', requireAdmin, (req, res) => res.redirect('/admin/dashboard'));
-router.get('/admin/dashboard', requireAdmin, controller.showAdminDashboard);
+router.get('/admin/dashboard', controller.showAdminDashboard);
 router.post('/admin/items/:id/accept-custody', requireAdmin, controller.acceptItemCustody);
```
- **Captured logs (outside repo scratch):** `C:\Users\Zien\.gemini\antigravity\brain\bab41da8-16bf-4598-8ef1-203608c4587f\scratch\swarm-verify\logs\mutation-m3.log` and `mutation-m3-reverted.log`
- **Rendered terminal screenshot (outside repo brain dir):** `C:\Users\Zien\.gemini\antigravity\brain\7b105fd2-5ef3-492b-959b-15fa3f84f697\mutation-m3-output.png`
- **Note:** Fails `tests/routes.test.js:62` (signed-in student must receive exact `403` with zero admin data).

## Final Restoration & Cleanliness Check

- Structured summary JSON: `C:\Users\Zien\.gemini\antigravity\brain\bab41da8-16bf-4598-8ef1-203608c4587f\scratch\swarm-verify\logs\mutation-summary.json`
- Every mutation returned to `exit 0`, **`Test Files 2 passed (2)`, `Tests 60 passed (60)`**, and empty `reverted_git_status` (`""`).
- `final_git_status` after all three cycles: `""` (clean).
- **Follow-up `8991d7ef` (`daba53a`) compatibility note:** `8991d7ef` touches only `db/schema.sql`, `migrations/autoMigrate.js`, and `migrations/hashOwnershipAnswers.js` — zero overlap with `M1` (`lib/validation.js:104`), `M2` (`controllers/itemController.js:1006`), or `M3` (`routes/itemRoutes.js:101`). The `mutated` copy stayed at `9d588bd` (`mutation-v2-clean-check.log`: `60/60`, `6.83s`, exit `0`); post-`daba53a` full-suite runs are captured in `integrated-v2-vitest-run1.log` (`6.80s`) and `integrated-v2-vitest-run2.log` (`6.61s`).
- Main repository (`C:\Documents\Passion Projects\2026\projectHanap`) remained untouched and clean at `90b312b`.
- **Refreshed logs & legacy screenshots:** `docs/testing/mutation-m1.log`, `mutation-m2.log`, and `mutation-m3.log` have been refreshed in PR 10 from the verified 60-test scratch logs (`9d588bd`). Janel's original 30-test screenshots remain preserved in `docs/testing-Lab1point2/screenshots/` for audit trail.
