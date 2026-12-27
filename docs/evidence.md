# HANAP Test Evidence

This document records the system test inventory from `HANAP_System_Test_Cases.csv` and provides instructions for capturing reproducible terminal evidence.

## Test Inventory

| ID | Module | Function | Type | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| TC-001 | Landing Page | Page access | Functional | Open the public home page and verify the HANAP introduction, primary actions, and navigation are displayed. |  |  |  |
| TC-002 | Landing Page | Primary navigation | Navigation | Use the landing page links to open sign-in or registration. |  |  |  |
| TC-003 | Landing Page | Responsive layout | Usability | Open the landing page at desktop, tablet, and mobile viewport sizes and verify content remains usable. |  |  |  |
| TC-004 | Login | Successful login | Functional | Sign in with a valid registered account and verify redirection to the role-appropriate page. |  |  |  |
| TC-005 | Login | Invalid login | Negative | Submit an incorrect email/password combination and verify access is denied. |  |  |  |
| TC-006 | Login | Required fields | Validation | Submit the login form with required fields empty. |  |  |  |
| TC-007 | Login | Google sign-in | Functional | Start Google sign-in and complete or cancel authorization. |  |  |  |
| TC-008 | Login | Password recovery link | Navigation | Open the forgot-password page from login. |  |  |  |
| TC-009 | Registration | Student registration | Functional | Register a new student using an allowed @my.cspc.edu.ph email and valid required details. |  |  |  |
| TC-010 | Registration | Staff registration | Functional | Register a staff account using an allowed @cspc.edu.ph email. |  |  |  |
| TC-011 | Registration | Disallowed email domain | Validation | Attempt registration with an email outside the allowed institutional domains. |  |  |  |
| TC-012 | Registration | Password confirmation | Validation | Submit mismatched password and confirmation values. |  |  |  |
| TC-013 | Forgot Password | Request reset code | Functional | Request a password reset code for an eligible registered account. |  |  |  |
| TC-014 | Forgot Password | Resend code | Functional | Resend the reset code and verify resend controls and cooldown behavior. |  |  |  |
| TC-015 | Forgot Password | Verify code | Functional | Enter the correct reset code before expiry. |  |  |  |
| TC-016 | Forgot Password | Invalid/expired code | Negative | Enter an incorrect, expired, or reused reset code. |  |  |  |
| TC-017 | Forgot Password | Reset password | Functional | Complete reset with a valid new password and confirmation. |  |  |  |
| TC-018 | Dashboard | Page access | Functional | Open Dashboard as an authenticated student/staff user and verify summary cards, reports, feeds, and actions. |  |  |  |
| TC-019 | Dashboard | Catalog link | Navigation | Open the campus catalog from Dashboard. |  |  |  |
| TC-020 | Dashboard | Report actions | Navigation | Open lost/found report actions from Dashboard. |  |  |  |
| TC-021 | Dashboard | Theme toggle | Usability | Switch between light and night mode and verify the preference is retained. |  |  |  |
| TC-022 | Browse Catalog | View listings | Functional | Open /catalog and verify item listings are displayed. |  |  |  |
| TC-023 | Browse Catalog | Filter by type | Functional | Filter listings by lost or found item type. |  |  |  |
| TC-024 | Browse Catalog | Filter by category | Functional | Apply a category filter and verify only matching listings are returned. |  |  |  |
| TC-025 | Browse Catalog | Search | Functional | Search by item name or other supported catalog text and verify matching results. |  |  |  |
| TC-026 | Browse Catalog | Clear filters | Functional | Clear applied search/filter values and verify the catalog resets. |  |  |  |
| TC-027 | Browse Catalog | Open item | Navigation | Select an item listing and open its item detail page. |  |  |  |
| TC-028 | Report Item | Report lost item | Functional | Submit a complete lost-item report with required fields and optional photo(s). |  |  |  |
| TC-029 | Report Item | Report found item | Functional | Submit a complete found-item report with required fields and optional photo(s). |  |  |  |
| TC-030 | Report Item | Required-field validation | Validation | Submit without required fields and verify validation messages. |  |  |  |
| TC-031 | Report Item | Invalid upload | Negative | Upload an unsupported file type or over-limit file count/size. |  |  |  |
| TC-032 | Report Item | Verification challenge | Functional | Configure or omit a private verification challenge as supported. |  |  |  |
| TC-033 | Report Item | Match preview | Functional | Submit report match-preview data and verify presented match results. |  |  |  |
| TC-034 | Item Details | View public details | Functional | Open a listing and verify item, location, date, status, and ownership information allowed for the viewer. |  |  |  |
| TC-035 | Item Details | Ownership match preview | Functional | Enter ownership answers and verify live match-preview behavior and threshold guidance. |  |  |  |
| TC-036 | Item Details | Submit claim | Functional | Submit a valid claim for an eligible item. |  |  |  |
| TC-037 | Item Details | Insufficient match | Negative | Submit ownership proof below the required/private-challenge threshold and verify claim restrictions. |  |  |  |
| TC-038 | Item Details | Guest claim guidance | Navigation | Open guest claim guidance and verify the Security Desk procedure is clear. |  |  |  |
| TC-039 | Claims Hub | Claims received | Functional | Open Claims and verify claims received and/or filed are grouped correctly. |  |  |  |
| TC-040 | Claims Hub | Open claim chat | Navigation | Open a listed claim to view its claim/chat page. |  |  |  |
| TC-041 | Claims Hub | Withdraw pending claim | Functional | Cancel a pending claim filed by the current user. |  |  |  |
| TC-042 | Claims Hub | Access control | Security | Attempt to open another userâ€™s claim/chat and verify unauthorized access is denied. |  |  |  |
| TC-043 | Claim Chat | Send message | Functional | Send a text message in an authorized claim chat. |  |  |  |
| TC-044 | Claim Chat | Phone masking | Security | Post or view a message containing a phone number and verify phone masking behavior. |  |  |  |
| TC-045 | Claim Chat | Approve claim | Functional | As finder or an authorized role, approve an eligible claim. |  |  |  |
| TC-046 | Claim Chat | Reject claim | Functional | As finder or an authorized role, reject an eligible claim. |  |  |  |
| TC-047 | Claim Chat | Escalate claim | Functional | Escalate a claim to Security or administration and verify status/notification changes. |  |  |  |
| TC-048 | Claim Chat | Status update | Functional | Update claim status using an authorized action and verify the resulting status. |  |  |  |
| TC-049 | My Reports | View own reports | Functional | Open My Reports and verify reports owned by the current user. |  |  |  |
| TC-050 | My Reports | Edit report | Navigation | Open a report edit page and verify existing values are loaded. |  |  |  |
| TC-051 | My Reports | Update status | Functional | Update an authorized report status and verify persistence. |  |  |  |
| TC-052 | My Reports | Delete report | Functional | Delete an owned report and verify removal/confirmation behavior. |  |  |  |
| TC-053 | Edit Report | Update details | Functional | Edit allowed item fields and save changes. |  |  |  |
| TC-054 | Edit Report | Private answer visibility | Security | Toggle private verification-answer visibility and verify it is masked appropriately. |  |  |  |
| TC-055 | Edit Report | Unauthorized edit | Security | Attempt to edit another userâ€™s report and verify access is denied. |  |  |  |
| TC-056 | Settings | Update profile | Functional | Update allowed personal profile fields and save. |  |  |  |
| TC-057 | Settings | Update password/security | Functional | Update account security credentials using valid current credentials. |  |  |  |
| TC-058 | Settings | Enable MFA | Functional | Start MFA enrollment and complete the supported verification flow. |  |  |  |
| TC-059 | Settings | Disable MFA | Functional | Disable MFA using an authorized flow. |  |  |  |
| TC-060 | Settings | Notification preferences | Functional | Change notification preferences and verify saved settings. |  |  |  |
| TC-061 | Settings | Delete account | Functional | Use the account-deletion flow and verify confirmation and resulting account state. |  |  |  |
| TC-062 | AI Assistant | Open assistant | Functional | Open the floating HANAP AI Assistant widget. |  |  |  |
| TC-063 | AI Assistant | Ask help question | Functional | Submit a valid help prompt and verify a relevant response or configured fallback. |  |  |  |
| TC-064 | AI Assistant | Privacy guardrail | Security | Ask for restricted/private records and verify the assistant does not disclose them. |  |  |  |
| TC-065 | Guest Claim Guide | View guide | Functional | Open the guest claim guide and verify Security Desk instructions and links. |  |  |  |
| TC-066 | Admin Dashboard | View dashboard | Functional | Open the administrator dashboard and verify summary, reports, claims, and handover areas. |  |  |  |
| TC-067 | Admin Dashboard | Accept custody | Functional | Accept custody of a found item using an authorized admin action. |  |  |  |
| TC-068 | Admin Dashboard | Log found item | Functional | Submit the office turn-in log form for a found item. |  |  |  |
| TC-069 | Admin Handover | View handovers | Functional | Open the administrator handover list and verify eligible claims/items. |  |  |  |
| TC-070 | Admin Handover | Open handover terminal | Navigation | Open a single physical handover terminal. |  |  |  |
| TC-071 | Admin Handover | Confirm release | Functional | Confirm a physical handover after supported identity/custody checks. |  |  |  |
| TC-072 | Admin Handover | Reject handover | Functional | Reject an ineligible or disputed physical handover. |  |  |  |
| TC-073 | Admin Users | View users | Functional | Open the users directory and verify listed account records. |  |  |  |
| TC-074 | Admin Users | Add user | Functional | Add a new directory user with valid required values. |  |  |  |
| TC-075 | Admin Users | Reset user quota | Functional | Reset an authorized userâ€™s quota and verify the resulting value/status. |  |  |  |
| TC-076 | Admin Users | Change role | Functional | Change a user role using an authorized action and verify persistence. |  |  |  |
| TC-077 | Admin Reports | View reports/archive | Functional | Open Reports & 60-Day Archive and verify report disposition records. |  |  |  |
| TC-078 | Admin Reports | Approve archive | Functional | Approve disposition/archive for an eligible stale report. |  |  |  |
| TC-079 | Admin Reports | Batch approve archive | Functional | Select multiple eligible reports and approve/archive them in batch. |  |  |  |
| TC-080 | Admin Reports | Export reports CSV | Functional | Download the reports CSV and verify export is produced. |  |  |  |
| TC-081 | Admin Analytics | View analytics | Functional | Open Analytics and verify P2P vs centralized custody metrics and charts. |  |  |  |
| TC-082 | Admin Audit Logs | View logs | Functional | Open audit logs and verify chronological security events. |  |  |  |
| TC-083 | Admin Audit Logs | Export audit CSV | Functional | Download the audit-log CSV and verify export is produced. |  |  |  |
| TC-084 | Authorization | Admin-only route | Security | As a non-admin, request an admin-only route directly. |  |  |  |
| TC-085 | Authorization | Protected route | Security | As a logged-out user, request a protected route directly. |  |  |  |
| TC-086 | Authorization | Logout | Functional | Log out and verify protected pages require authentication again. |  |  |  |
| TC-087 | Error Handling | Invalid route | Negative | Request an unknown route and verify the not-found/error page. |  |  |  |
| TC-088 | Error Handling | Server error | Negative | Trigger or simulate an application error and verify a safe error response/page. |  |  |  |
| TC-089 | H-01 Custody Verification | Handover protocol enforcement | Security | Open an eligible physical handover, clear or omit verification confirmations, and attempt to confirm release as an administrator. | The server must require the supported custody and identity/verification evidence and must not allow a confirm action based only on presentation checkboxes., |  |  |
| TC-090 | H-02 Oversized Upload | Photo upload limit handling | Negative | Upload or submit a photo larger than 5 MB to /items/new (also verify behavior through the deployed proxy/platform). | The application or platform must return a clear user-facing upload-size error and must not produce an unexplained 413 or lose the report form unexpectedly., |  |  |
| TC-091 | H-03 Logout Security | Session-changing logout action | Security | Trigger logout from the account dropdown and by possible preload/link scenarios. | Logout should require an intentional session-changing action and,  when implemented,  POST/CSRF protection; unrelated page loads/preloads must not terminate the session., |  |  |
| TC-092 | H-04 Handover Concurrency | Atomic handover processing | Security | Submit confirm and reject for the same handover concurrently or simulate one database step failing. | Only one terminal outcome should be committed; claim status,  item status,  custody records,  messages,  and audit records must remain consistent and the competing action must be rejected., |  |  |
| TC-093 | H-05 Claim Escalation | Atomic escalation update | Functional | Escalate an eligible pending/approved claim and simulate or reproduce concurrent status changes/message-write failure. | The claim should become escalated only as one consistent operation,  and status/message/audit state must not be partially committed or overwritten by stale status actions., |  |  |
| TC-094 | H-06 Assistant Session Expiry | Expired-session handling | Negative | Sign out or expire the session while the AI Assistant remains open, then submit a prompt. | The assistant must show one consistent sign-in-required message and direct the user to login; it must not expose technical 401/403/CSRF details to normal users., |  |  |
| TC-095 | H-07 Login Account Enumeration | Institutional account existence | Security | Submit a valid institutional-domain email that is not registered and compare login behavior with an existing but wrong-password account. | Unknown-account and invalid-password responses must not reliably distinguish whether an institutional account exists., |  |  |
| TC-096 | H-08 Match Preview | Back and form-state preservation | Usability | Start a report, enter text fields and select supported photos, open match preview, then use Back/close and return to /items/new. | The report fields and supported browser/file-input state should remain usable and not unexpectedly be lost; the user should be able to continue or be warned/restore before submission., |  |  |
| TC-097 | H-09 Admin Navbar | Admin responsive navigation | Usability | Open admin pages at approximately 1024px and nearby desktop/tablet widths and inspect the navbar/right controls. | Navigation and controls must remain accessible without clipping, overlap, or unusable links. |  |  |
| TC-098 | H-10 Account Dropdown | Dropdown and logout interactions | Usability | Open and close the account dropdown using mouse, keyboard, outside click, and Escape where supported; then test Logout. | The dropdown should open/close predictably, remain positioned on-screen, expose keyboard/focus behavior, and logout should not leave a stuck or hidden menu. |  |  |
| TC-099 | H-11 Ownership Challenges | Challenge answer protection | Security | Inspect database/schema and application storage for ownership challenge answers, including backups or an authorized test database copy. | Challenge answers must not be stored in plaintext as the primary verification representation; the system should use a protected one-way verification representation compatible with verification requirements. |  |  |
| TC-100 | H-12 JSON 404 | API 404 diagnostic accuracy | Negative | Request several unknown JSON/API routes and inspect responses. | Each unknown route should return an appropriate route/resource-specific not-found response rather than the match-check endpoint's message unless that endpoint is actually missing. |  |  |
| TC-101 | H-13 Claims Query Performance | Claims list scale | Performance | Load /claims or related dashboards with representative large claim/chat datasets and inspect response time/query behavior. | The page should remain usable within the accepted environment benchmark and avoid unnecessary correlated work for images/latest messages. |  |  |
| TC-102 | H-14 Dialog Accessibility | Keyboard and assistive technology | Accessibility | Navigate match-preview/modal and account-dropdown controls using keyboard only and inspect dialog/menu names and focus behavior. | Dialogs/menus should have usable names and focus behavior, support expected Escape/close controls, keep focus contained or managed appropriately, and expose state to assistive technology. |  |  |
| TC-103 | H-15 Custody Ticket Label | Role-neutral ticket/case label | Usability | Open custody handover terminals for guest and non-guest claims. | Ticket/case labels must not misleadingly identify non-guests with a guest-style G prefix; the identifier should match claimant role/context. |  |  |


## Execution Evidence

Run tests from the project root and save real output:

```powershell
New-Item -ItemType Directory -Force docs/testing | Out-Null

# Vitest entry point currently configured by package.json.
npm test 2>&1 | Tee-Object -FilePath docs/testing/vitest-output.log

# Repository QA lifecycle script (not qa-lifecycle.js).
# Credentialed/live steps require QA_ADMIN_EMAIL, QA_ADMIN_PASSWORD,
# QA_TEST_PASSWORD, and optionally QA_MFA_CODE.
node tests/e2e_live_audit.js 2>&1 |
    Tee-Object -FilePath docs/testing/qa-lifecycle-output.log
```

To preserve a failing exit code in PowerShell:

```powershell
npm test 2>&1 | Tee-Object -FilePath docs/testing/vitest-output.log
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

node tests/e2e_live_audit.js 2>&1 |
    Tee-Object -FilePath docs/testing/qa-lifecycle-output.log
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```

`npm test` currently uses Vitest and is expected to report “No test files found” until the
project's `test_*.js` suites are renamed to Vitest's default `*.test.js`/`*.spec.js`
patterns or Vitest is configured to include them. The repository's Node suites can be
captured with, for example:

```powershell
node --test tests/test_assistant.js tests/test_device_trust.js tests/test_google_oauth.js 2>&1 |
    Tee-Object -FilePath docs/testing/node-unit-output.log
```

## Evidence Log Format

For each run, record:

- Command and environment (`.env.test`, test/local/live target).
- Date/time and tester.
- Exit code and summary output.
- Link or relative path to the captured log.
- Failures, corrective actions, and retest result.

## Source

- Test case source: `HANAP_System_Test_Cases.csv`
- Application test code: `tests/`
- Several CSV expected-result fields contain unquoted commas (including TC-097, TC-098, and TC-102). Quote or otherwise escape those CSV fields correctly before using the CSV in automated tooling.

Do not treat generated or edited evidence documents as a passing test; status fields should be updated only from observed execution output.

