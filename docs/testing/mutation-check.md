# Mutation Check — Project HANAP (Lab 1.2 Step 11)

Verified in an isolated disposable copy of `main` at **`3f5f52cac4f164c02c810f1ba349ff69c16444f9`** (`Node v24.18.0`, `npm 11.16.0`, `MariaDB 10.4.32-MariaDB` on `127.0.0.1:3348`, DB `campus_system_test`, scoped user `hanap_tester@127.0.0.1`, remote DB URL env vars cleared). Each mutation was applied **one at a time**, tested with `npm test -- --reporter=verbose`, reverted cleanly, and re-verified green (**`3 passed (3), 66 passed (66)`**, exit `0`) before proceeding to the next mutation.

> [!NOTE]
> **Historical baseline records & PR `#87` currency:** Older PR #64 30-test screenshots in `docs/testing-Lab1point2/screenshots/` (`mutation-check m{1.4,2.2,3.2}.png`, etc.) are preserved untouched as historical records. The `M1`–`M3` mutation runs and portable links below were executed against `main` **`3f5f52c`** (66-test suite: `27` `tests/validation.test.js` + `37` `tests/routes.test.js` + `2` `tests/photoUpload.test.js`). In subsequent PR `#87` (`b1ae0b2`), `lib/validation.js` and `routes/itemRoutes.js` were completely untouched, and in `controllers/itemController.js` only `tokenizeMatchText()` changed (`showClaimChat`'s ownership guard logic was untouched; line shifted `1006 → 1007`). The current `9f8bb1c` / PR `#87` (`b1ae0b2`) green double-run (`66/66` ×2) is recorded in [test-run.txt](test-run.txt).

## Summary Table (`main` @ `3f5f52c` — 66-Test Suite)

| # | Where | Exact Mutation | Mutated Run | Named Failing Test(s) | Reverted Run | Status |
|---|---|---|---|---|---|---|
| M1 | `lib/validation.js:104` | `} else if (!proof) {` → `} else if (proof.length < 0) {` | `exit 1`; `2 failed \| 1 passed (3)`; **`4 failed \| 62 passed (66)`**; `Start 18:19:56`; `Duration 7.07s` | `tests/routes.test.js`: `M1 POST /items/:id/claim with empty proof returns exact 422 via shared validateClaim and inserts zero rows` (`expected 302 to be 422`)<br>`tests/validation.test.js`: `TC-035/036 proof length 0 chars (min-1) is rejected`, `TC-036 returns the exact lost-report error when lost-item proof is empty or spaces`, `handles missing, null, undefined, and non-string claim proof inputs safely` (`expected true to be false`) | `exit 0`; `3 passed (3)`, **`66 passed (66)`**; `Start 18:20:04`; `Duration 7.05s`; clean `git status` | **Caught** |
| M2 | `controllers/itemController.js:1006` *(claim-chat ownership guard; no `WHERE id = ? AND user_id = ?` SQL delete clause exists)* | `if (!userIsAdmin && !userIsClaimant && !userIsReporter) {` → `if (false) {` | `exit 1`; `1 failed \| 2 passed (3)`; **`1 failed \| 65 passed (66)`**; `Start 18:20:12`; `Duration 6.95s` | `tests/routes.test.js`: `TC-042/M2 unrelated student s3 is denied seeded private claim/chat 101 with zero marker leak` (`expected 200 to be 302`) | `exit 0`; `3 passed (3)`, **`66 passed (66)`**; `Start 18:20:20`; `Duration 6.77s`; clean `git status` | **Caught** |
| M3 | `routes/itemRoutes.js:101` *(no generic `requireRole(...)` helper; uses `requireAdmin`)* | `router.get('/admin/dashboard', requireAdmin, controller.showAdminDashboard);` → `router.get('/admin/dashboard', controller.showAdminDashboard);` | `exit 1`; `1 failed \| 2 passed (3)`; **`1 failed \| 65 passed (66)`**; `Start 18:20:28`; `Duration 6.74s` | `tests/routes.test.js`: `TC-084 signed-in student GET /admin/dashboard returns exact 403 with no admin data` (`expected 200 to be 403`) | `exit 0`; `3 passed (3)`, **`66 passed (66)`**; `Start 18:20:36`; `Duration 6.83s`; clean `git status` | **Caught** |

## Exact Diffs & Portable Evidence Links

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
- **Logs:** [mutation-m1.log](mutation-m1.log) (red, `4 failed | 62 passed (66)`) · [mutation-m1-reverted.log](mutation-m1-reverted.log) (green, `66 passed (66)`)
- **Screenshot:** [mutation-m1-red.png](../testing-Lab1point2/screenshots/mutation-m1-red.png)
- **Note:** Fails **both** the unit suite (`tests/validation.test.js`, 3 tests) **and** the shared-validator route test (`tests/routes.test.js`, 1 test).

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
- **Logs:** [mutation-m2.log](mutation-m2.log) (red, `1 failed | 65 passed (66)`) · [mutation-m2-reverted.log](mutation-m2-reverted.log) (green, `66 passed (66)`)
- **Screenshot:** [mutation-m2-red.png](../testing-Lab1point2/screenshots/mutation-m2-red.png)
- **Note:** Fails `TC-042/M2` (`s3` must be denied seeded private claim `101` with zero private marker leak).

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
- **Logs:** [mutation-m3.log](mutation-m3.log) (red, `1 failed | 65 passed (66)`) · [mutation-m3-reverted.log](mutation-m3-reverted.log) (green, `66 passed (66)`)
- **Screenshot:** [mutation-m3-red.png](../testing-Lab1point2/screenshots/mutation-m3-red.png)
- **Note:** Fails `TC-084` (signed-in student must receive exact `403` with zero admin data).

## Final Restoration & Cleanliness Check

- Every mutation returned to `exit 0`, **`Test Files 3 passed (3)`, `Tests 66 passed (66)`**, with clean `git status` after each revert.
- All logs in `docs/testing/` are UTF-8 (no BOM), zero ANSI escape sequences, and contain zero private machine paths.
- Baseline double-run verbose output on **`9f8bb1c` (merged PR `#87` `b1ae0b2`)** is recorded in [test-run.txt](test-run.txt) (Run 1 `7.29s` + Run 2 `7.37s`, exit `0`) and [vitest-output.log](vitest-output.log) (Run 2). *(The `M1`–`M3` mutations above ran against `3f5f52c`, whose mutated guard logic is unchanged in `b1ae0b2`.)*
- Historical 30-test screenshots remain preserved in `docs/testing-Lab1point2/screenshots/` for audit trail; historical 61-test `550875e` output is preserved verbatim at [test-run-550875e.txt](test-run-550875e.txt).
