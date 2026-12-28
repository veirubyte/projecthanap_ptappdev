# Clean-Clone Test Record

- **System:** Project HANAP (`https://github.com/veirubyte/projecthanap_ptappdev`)
- **Rehearsed Commit:** `a3decd3` (merged into `main` as `ca9c90a` via PR #90)
- **Environment:** Windows PowerShell, Node `v24.18.0`, npm `11.16.0`, isolated disposable MariaDB `10.4.32` (`127.0.0.1:3350`, `campus_system_test`, remote DB env vars cleared)

## 1. Team Technical Clean-Clone Rehearsal

This internal rehearsal verifies that a fresh extraction of commit `a3decd3` installs and runs using only the repository, lockfile, and documented environment configuration. All local paths and cookies are redacted.

| Step | Command / Action | Result | Evidence |
|---:|---|---|---|
| 1 | Fresh extraction of `a3decd3` (no copied `node_modules` or `.env`) | Clean directory verified | Internal Lab 1.3 rehearsal |
| 2 | `npm ci --omit=dev` | **PASS** (exit `0`, added 153 packages in 16s, `found 0 vulnerabilities`) | [`audit.txt`](audit.txt) (Section 3) |
| 3 | `npm start` (`NODE_ENV=test`, `PORT=3027`, local MariaDB) | **PASS** (`[HANAP] Server active on http://localhost:3027`) | [`audit.txt`](audit.txt) (Section 3) |
| 4 | `GET http://127.0.0.1:3027/health` | **PASS** (`HTTP/1.1 200 OK`, body `{"status":"ok"}`) | [`audit.txt`](audit.txt) (Section 3) |
| 5 | Full `npm ci` + `npm test -- --reporter=verbose` (2 consecutive runs against isolated MariaDB `10.4.32`) | **PASS** (Run 1: `66/66`, 10.99s, exit `0`; Run 2: `66/66`, 9.70s, exit `0`) | [`../testing/test-run.txt`](../testing/test-run.txt) |
| 6 | Session restart check (`user_sessions` persistence across Node stop/start) | **PASS** (`COUNT(*)=2`, same cookie -> `200`, no cookie -> `302`) | [`audit.txt`](audit.txt) (Section 4) |

**Defect caught and fixed during rehearsal:** On baseline commit `7740d83`, `npm ci --omit=dev && npm start` crashed immediately with `Error: Cannot find module 'dotenv'` because `dotenv` was placed in `devDependencies`. Commit `a3decd3` (PR #90, `ca9c90a`) moved `dotenv` into runtime `dependencies` and upgraded `mysql2` to `3.27.0`, resolving both the startup crash and the high-severity audit advisory.

## 2. Clean-Clone Test Sign-Off Block (Lab 3 p. 5)

> **Honesty notice:** Per Lab 3 rules, an external peer group must perform and sign off on an independent clean-clone installation using only the repository README. This block is intentionally left **blank** until another group executes it.

| Field | Entry |
|---|---|
| **Tester (other group)** | _Pending peer group execution and signature_ |
| **Date** | _Pending_ |
| **OS / Node version** | _Pending_ |
| **Commit tested** | _Pending (target: `ca9c90a` or latest `main`)_ |
| **Clone & `npm ci` completed from README alone?** | _Pending (Yes / No)_ |
| **Database imported & app started?** | _Pending (Yes / No)_ |
| **Core flow verified (register/login/report/logout)?** | _Pending (Yes / No)_ |
| **Blocker or README gap found?** | _Pending_ |
| **Signature** | _Pending peer group execution and signature_ |
