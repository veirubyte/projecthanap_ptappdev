# Mutation Check — Project HANAP

| # | Where | Exact mutation | Failing test name(s) | Status |
|---|-------|----------------|----------------------|--------|
| M1 | `lib/validation.js` | `else if (!proof)` changed to `else if (false)` (the requested `< 5` → `< 3` target was not present) | `TC-035/036 proof length 0 is 1 character below the minimum`, `TC-036 uses the lost-report proof error for empty lost-report proof`, `TC-035/036 uses the ownership proof error for empty general proof` | Caught: 3 failed / 27 passed |
| M2 | `controllers/itemController.js` delete handler | Delete ownership guard `if (!isAdmin(user) && item.user_id !== user.id)` changed to `if (false)` (the requested SQL `WHERE id = ? AND user_id = ?` was not present) | `TC-042 student cannot delete another user report` | Caught: 1 failed / 29 passed |
| M3 | `routes/itemRoutes.js` `/admin/dashboard` route | `requireAdmin` replaced by `(req, res, next) => next()` | Seeded non-admin `s1`, `s2`, `staff1`, and `guest1` admin-page checks; `TC-066 non-admin is refused access to the admin dashboard` | Caught: 5 failed / 25 passed |

## M1 — validation

- **Command:** `npm test`
- **Red run:** 1 test file failed, 1 passed; 3 tests failed, 27 passed.
- **Log:** [mutation-m1.log](mutation-m1.log)
- **Screenshot:** ![M1 red test output](../testing-Lab1point2/screenshots/mutation-check%20m1.4.png)

## M2 — ownership/delete protection

- **Command:** `npm test`
- **Red run:** 1 test file failed, 1 passed; 1 test failed, 29 passed.
- **Failure:** the cross-account delete redirected to `/my-reports?msg=Report deleted successfully.` instead of containing `Unauthorized`.
- **Log:** [mutation-m2.log](mutation-m2.log)
- **Screenshot:** ![M2 red test output](../testing-Lab1point2/screenshots/mutation-check%20m2.2.png)

## M3 — role protection

- **Command:** `npm test`
- **Red run:** 1 test file failed, 1 passed; 5 tests failed, 25 passed.
- **Log:** [mutation-m3.log](mutation-m3.log)
- **Screenshot:** ![M3 red test output](../testing-Lab1point2/screenshots/mutation-check%20m3.2.png)

## Final verification

- Mutations M1, M2, and M3 were restored.
- [Mutation-marker check]: no `else if (false)`, `if (false)`, or route middleware bypass remained in the mutation targets.
- `npm test`: **2 test files passed, 30 tests passed**.

## Repository status

The repository was not fully clean before or after this mutation exercise due to pre-existing/unrelated working-tree changes. Mutation targets were restored and the final mutation-marker check was clean. Run `git status` before considering the checkout clean.
