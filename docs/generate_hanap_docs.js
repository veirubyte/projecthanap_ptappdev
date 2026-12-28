const fs = require('fs');
const path = require('path');

const cases = [
  ['Landing Page', 'Page access', 'Functional', 'Open the public home page and verify the HANAP introduction, primary actions, and navigation are displayed.'],
  ['Landing Page', 'Primary navigation', 'Navigation', 'Use the landing page links to open sign-in or registration.'],
  ['Landing Page', 'Responsive layout', 'Usability', 'Open the landing page at desktop, tablet, and mobile viewport sizes and verify content remains usable.'],

  ['Login', 'Successful login', 'Functional', 'Sign in with a valid registered account and verify redirection to the role-appropriate page.'],
  ['Login', 'Invalid login', 'Negative', 'Submit an incorrect email/password combination and verify access is denied.'],
  ['Login', 'Required fields', 'Validation', 'Submit the login form with required fields empty.'],
  ['Login', 'Google sign-in', 'Functional', 'Start Google sign-in and complete or cancel authorization.'],
  ['Login', 'Password recovery link', 'Navigation', 'Open the forgot-password page from login.'],

  ['Registration', 'Student registration', 'Functional', 'Register a new student using an allowed @my.cspc.edu.ph email and valid required details.'],
  ['Registration', 'Staff registration', 'Functional', 'Register a staff account using an allowed @cspc.edu.ph email.'],
  ['Registration', 'Disallowed email domain', 'Validation', 'Attempt registration with an email outside the allowed institutional domains.'],
  ['Registration', 'Password confirmation', 'Validation', 'Submit mismatched password and confirmation values.'],

  ['Forgot Password', 'Request reset code', 'Functional', 'Request a password reset code for an eligible registered account.'],
  ['Forgot Password', 'Resend code', 'Functional', 'Resend the reset code and verify resend controls and cooldown behavior.'],
  ['Forgot Password', 'Verify code', 'Functional', 'Enter the correct reset code before expiry.'],
  ['Forgot Password', 'Invalid/expired code', 'Negative', 'Enter an incorrect, expired, or reused reset code.'],
  ['Forgot Password', 'Reset password', 'Functional', 'Complete reset with a valid new password and confirmation.'],

  ['Dashboard', 'Page access', 'Functional', 'Open Dashboard as an authenticated student/staff user and verify summary cards, reports, feeds, and actions.'],
  ['Dashboard', 'Catalog link', 'Navigation', 'Open the campus catalog from Dashboard.'],
  ['Dashboard', 'Report actions', 'Navigation', 'Open lost/found report actions from Dashboard.'],
  ['Dashboard', 'Theme toggle', 'Usability', 'Switch between light and night mode and verify the preference is retained.'],

  ['Browse Catalog', 'View listings', 'Functional', 'Open /catalog and verify item listings are displayed.'],
  ['Browse Catalog', 'Filter by type', 'Functional', 'Filter listings by lost or found item type.'],
  ['Browse Catalog', 'Filter by category', 'Functional', 'Apply a category filter and verify only matching listings are returned.'],
  ['Browse Catalog', 'Search', 'Functional', 'Search by item name or other supported catalog text and verify matching results.'],
  ['Browse Catalog', 'Clear filters', 'Functional', 'Clear applied search/filter values and verify the catalog resets.'],
  ['Browse Catalog', 'Open item', 'Navigation', 'Select an item listing and open its item detail page.'],

  ['Report Item', 'Report lost item', 'Functional', 'Submit a complete lost-item report with required fields and optional photo(s).'],
  ['Report Item', 'Report found item', 'Functional', 'Submit a complete found-item report with required fields and optional photo(s).'],
  ['Report Item', 'Required-field validation', 'Validation', 'Submit without required fields and verify validation messages.'],
  ['Report Item', 'Invalid upload', 'Negative', 'Upload an unsupported file type or over-limit file count/size.'],
  ['Report Item', 'Verification challenge', 'Functional', 'Configure or omit a private verification challenge as supported.'],
  ['Report Item', 'Match preview', 'Functional', 'Submit report match-preview data and verify presented match results.'],

  ['Item Details', 'View public details', 'Functional', 'Open a listing and verify item, location, date, status, and ownership information allowed for the viewer.'],
  ['Item Details', 'Ownership match preview', 'Functional', 'Enter ownership answers and verify live match-preview behavior and threshold guidance.'],
  ['Item Details', 'Submit claim', 'Functional', 'Submit a valid claim for an eligible item.'],
  ['Item Details', 'Insufficient match', 'Negative', 'Submit ownership proof below the required/private-challenge threshold and verify claim restrictions.'],
  ['Item Details', 'Guest claim guidance', 'Navigation', 'Open guest claim guidance and verify the Security Desk procedure is clear.'],

  ['Claims Hub', 'Claims received', 'Functional', 'Open Claims and verify claims received and/or filed are grouped correctly.'],
  ['Claims Hub', 'Open claim chat', 'Navigation', 'Open a listed claim to view its claim/chat page.'],
  ['Claims Hub', 'Withdraw pending claim', 'Functional', 'Cancel a pending claim filed by the current user.'],
  ['Claims Hub', 'Access control', 'Security', 'Attempt to open another user’s claim/chat and verify unauthorized access is denied.'],

  ['Claim Chat', 'Send message', 'Functional', 'Send a text message in an authorized claim chat.'],
  ['Claim Chat', 'Phone masking', 'Security', 'Post or view a message containing a phone number and verify phone masking behavior.'],
  ['Claim Chat', 'Approve claim', 'Functional', 'As finder or an authorized role, approve an eligible claim.'],
  ['Claim Chat', 'Reject claim', 'Functional', 'As finder or an authorized role, reject an eligible claim.'],
  ['Claim Chat', 'Escalate claim', 'Functional', 'Escalate a claim to Security or administration and verify status/notification changes.'],
  ['Claim Chat', 'Status update', 'Functional', 'Update claim status using an authorized action and verify the resulting status.'],

  ['My Reports', 'View own reports', 'Functional', 'Open My Reports and verify reports owned by the current user.'],
  ['My Reports', 'Edit report', 'Navigation', 'Open a report edit page and verify existing values are loaded.'],
  ['My Reports', 'Update status', 'Functional', 'Update an authorized report status and verify persistence.'],
  ['My Reports', 'Delete report', 'Functional', 'Delete an owned report and verify removal/confirmation behavior.'],

  ['Edit Report', 'Update details', 'Functional', 'Edit allowed item fields and save changes.'],
  ['Edit Report', 'Private answer visibility', 'Security', 'Toggle private verification-answer visibility and verify it is masked appropriately.'],
  ['Edit Report', 'Unauthorized edit', 'Security', 'Attempt to edit another user’s report and verify access is denied.'],

  ['Settings', 'Update profile', 'Functional', 'Update allowed personal profile fields and save.'],
  ['Settings', 'Update password/security', 'Functional', 'Update account security credentials using valid current credentials.'],
  ['Settings', 'Enable MFA', 'Functional', 'Start MFA enrollment and complete the supported verification flow.'],
  ['Settings', 'Disable MFA', 'Functional', 'Disable MFA using an authorized flow.'],
  ['Settings', 'Notification preferences', 'Functional', 'Change notification preferences and verify saved settings.'],
  ['Settings', 'Delete account', 'Functional', 'Use the account-deletion flow and verify confirmation and resulting account state.'],

  ['AI Assistant', 'Open assistant', 'Functional', 'Open the floating HANAP AI Assistant widget.'],
  ['AI Assistant', 'Ask help question', 'Functional', 'Submit a valid help prompt and verify a relevant response or configured fallback.'],
  ['AI Assistant', 'Privacy guardrail', 'Security', 'Ask for restricted/private records and verify the assistant does not disclose them.'],

  ['Guest Claim Guide', 'View guide', 'Functional', 'Open the guest claim guide and verify Security Desk instructions and links.'],

  ['Admin Dashboard', 'View dashboard', 'Functional', 'Open the administrator dashboard and verify summary, reports, claims, and handover areas.'],
  ['Admin Dashboard', 'Accept custody', 'Functional', 'Accept custody of a found item using an authorized admin action.'],
  ['Admin Dashboard', 'Log found item', 'Functional', 'Submit the office turn-in log form for a found item.'],

  ['Admin Handover', 'View handovers', 'Functional', 'Open the administrator handover list and verify eligible claims/items.'],
  ['Admin Handover', 'Open handover terminal', 'Navigation', 'Open a single physical handover terminal.'],
  ['Admin Handover', 'Confirm release', 'Functional', 'Confirm a physical handover after supported identity/custody checks.'],
  ['Admin Handover', 'Reject handover', 'Functional', 'Reject an ineligible or disputed physical handover.'],

  ['Admin Users', 'View users', 'Functional', 'Open the users directory and verify listed account records.'],
  ['Admin Users', 'Add user', 'Functional', 'Add a new directory user with valid required values.'],
  ['Admin Users', 'Reset user quota', 'Functional', 'Reset an authorized user’s quota and verify the resulting value/status.'],
  ['Admin Users', 'Change role', 'Functional', 'Change a user role using an authorized action and verify persistence.'],

  ['Admin Reports', 'View reports/archive', 'Functional', 'Open Reports & 60-Day Archive and verify report disposition records.'],
  ['Admin Reports', 'Approve archive', 'Functional', 'Approve disposition/archive for an eligible stale report.'],
  ['Admin Reports', 'Batch approve archive', 'Functional', 'Select multiple eligible reports and approve/archive them in batch.'],
  ['Admin Reports', 'Export reports CSV', 'Functional', 'Download the reports CSV and verify export is produced.'],

  ['Admin Analytics', 'View analytics', 'Functional', 'Open Analytics and verify P2P vs centralized custody metrics and charts.'],

  ['Admin Audit Logs', 'View logs', 'Functional', 'Open audit logs and verify chronological security events.'],
  ['Admin Audit Logs', 'Export audit CSV', 'Functional', 'Download the audit-log CSV and verify export is produced.'],

  ['Authorization', 'Admin-only route', 'Security', 'As a non-admin, request an admin-only route directly.'],
  ['Authorization', 'Protected route', 'Security', 'As a logged-out user, request a protected route directly.'],
  ['Authorization', 'Logout', 'Functional', 'Log out and verify protected pages require authentication again.'],
  ['Error Handling', 'Invalid route', 'Negative', 'Request an unknown route and verify the not-found/error page.'],
  ['Error Handling', 'Server error', 'Negative', 'Trigger or simulate an application error and verify a safe error response/page.'],
];

function csvCell(value) {
  const text = value == null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const headers = ['ID', 'Module', 'Function', 'Type', 'Scenario', 'Expected Result', 'Actual Result', 'Status', 'Tester', 'Date Tested', 'Corrective Action'];
const rows = [headers];
cases.forEach((c, i) => rows.push([`TC-${String(i + 1).padStart(3, '0')}`, ...c, '', '', '', '', '', '']));

const csv = rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
fs.writeFileSync(path.join(__dirname, 'HANAP_System_Test_Cases.csv'), csv, 'utf8');

const manual = `# Project HANAP User Manual

## 1. Document Information

- **Project:** Project HANAP (Holistic Asset Notification & Access Portal)
- **System:** Campus Lost and Found and Item Tracking System
- **Prepared from:** Project routes, views, controllers, middleware, and README in this repository
- **Audience:** Students, faculty/staff, campus guests/parents, administrators, and security personnel

## 2. System Overview

Project HANAP supports campus lost-and-found reporting, found-item custody, item catalogs, ownership verification, claims, peer-to-peer communication, Security Desk handover, account administration, lifecycle archiving, analytics, and audit logging.

## 3. Roles and Access

| Role | Typical access |
|---|---|
| Student | Dashboard, catalog, report items, claim items, claims/chat, My Reports, settings |
| Faculty/staff | Similar reporting, catalog, claims, and account functions |
| Guest/parent | Public catalog and guest claim guidance; account functions may require registration/linking |
| Administrator/security | Admin dashboard, custody handover, user management, reports/archive, analytics, audit logs |

## 4. Access and Account Pages

### 4.1 Landing Page

- Open the system URL.
- Review the public introduction and available actions.
- Use navigation to sign in, register, browse where available, or view guest guidance.

### 4.2 Login

1. Open **Login**.
2. Enter a registered email and password.
3. Select the sign-in action.
4. Valid users are redirected according to role.
5. Google sign-in may be used if configured and authorized.
6. Use **Forgot Password** if account credentials are unavailable.

### 4.3 Registration

1. Open **Register**.
2. Enter the required name, role/account, email, password, and confirmation values.
3. Student accounts should use an allowed \`@my.cspc.edu.ph\` address; faculty/staff accounts should use an allowed \`@cspc.edu.ph\` address.
4. Submit the form and follow the account confirmation or sign-in flow.

### 4.4 Forgot Password

The reset workflow generally includes request, optional resend, code verification, and password reset. Request a code, enter the code within its validity period, then enter and confirm a new password. Administrative accounts may be subject to additional protections.

## 5. Student and Staff Pages

### 5.1 Dashboard

Dashboard is the role-appropriate starting area. Review report summaries, campus item feed, live claims, recent reports, quick actions, notifications, and account controls. Use navigation links to open the catalog or reporting functions.

### 5.2 Browse Catalog

- Open **Browse Catalog**.
- Search using the available text field.
- Filter by item type, category, period, or other controls shown on the page.
- Clear filters to restore the broader list.
- Select an item to open item details.

### 5.3 Report Item

1. Open **Report Item**.
2. Choose lost or found item type.
3. Enter item name, category, description, location, date, and other required information.
4. Add supported photos within the displayed count, type, and size limits.
5. For applicable found-item reports, configure an ownership verification challenge and answer if desired.
6. Review and submit.
7. The system may preview possible matches before final report submission.

### 5.4 Item Details

Review listing information and available status/actions. Eligible claimants can enter ownership proof and use the match preview. If the item uses a private challenge and the required match threshold is not met, refine the answer or do not submit an unsupported claim.

### 5.5 Claims Hub

Open **Claims** to review claims received and claims filed. Select a claim to open its chat/thread. Pending claims may be withdrawn by the claimant where permitted.

### 5.6 Claim Chat

Use the claim chat to send authorized messages and review status. Finder/authorized users may approve or reject claims. Claims may be escalated to administration/security when disputes or custody needs arise. Phone numbers should be treated as sensitive and may be masked by the system.

### 5.7 My Reports

Open **My Reports** to review reports owned by the account. Open a report for details or editing, update allowed status values, or delete a report subject to permissions and confirmation.

### 5.8 Edit Report

Update allowed report fields and save. Private verification answers may be masked and revealable only through supported controls. A user should not edit another owner’s report.

### 5.9 Account Settings

Use Account Settings to:

- update allowed profile details;
- change password/security credentials;
- enable or disable MFA;
- configure notification preferences;
- initiate supported account deletion or guardian/student-link actions.

Complete confirmation steps before destructive or security-sensitive changes.

### 5.10 HANAP AI Assistant

Open the floating assistant, enter a help question, and review the response. The assistant provides system guidance and may use a built-in fallback if AI configuration is unavailable. Do not use the assistant to request restricted records or sensitive account data.

### 5.11 Guest Claim Guide

Guests can open the guide to understand which items may require an account and how to follow the Campus Security Desk claim procedure.

## 6. Administrator and Security Pages

### 6.1 Admin Dashboard

Review system summaries, recent reports, claims, and custody activity. Authorized actions may include accepting custody of an item and logging a found item at the Security Desk.

### 6.2 Custody Handover

- Open **Handover**.
- Review pending custody and claim records.
- Open a specific handover terminal.
- Verify supported identity/custody requirements.
- Confirm release or reject the handover, with required supporting status/data.

### 6.3 Admin Users

Review the user directory. Authorized administrators may add directory users, reset user quotas, and change roles. Role changes must be made carefully because they affect access.

### 6.4 Reports and 60-Day Archive

Review active, stale, and disposition records. Eligible stale reports may be approved for archive individually or in batches. Export report data through the provided CSV action.

### 6.5 Analytics

Review P2P versus centralized custody performance, category distribution, turnaround metrics, and other system statistics shown on the page.

### 6.6 Audit Logs

Review chronological security/system events and filters shown on the page. Download audit logs through the CSV export action.

## 7. General Navigation and Controls

- Use the floating/top navigation to move between pages.
- Use the theme control to switch light/night appearance.
- Use notification indicators to reach claims or handover activity.
- Account menus provide settings and logout.
- On narrow screens, use the responsive navigation menu.

## 8. Expected Safe/Normal Behavior

- Required fields and invalid values should be rejected with understandable feedback.
- Protected and admin pages should require the appropriate authenticated role.
- Sensitive/private verification answers should not be broadly exposed.
- Logout or session expiry should prevent continued access to protected routes.
- Unknown pages and server errors should provide safe not-found/error handling.

## 9. Troubleshooting

| Issue | Recommended action |
|---|---|
| Cannot sign in | Verify email/password, account status, and institutional domain; use password recovery |
| Reset code unavailable | Request/resend according to cooldown, check email/SMTP configuration, and verify expiry |
| Cannot access admin page | Confirm account role and sign in with an authorized administrator |
| Upload rejected | Check file type/count/size and required report fields |
| Claim cannot be submitted | Review match threshold, item eligibility, authentication, and claim status |
| Page unavailable | Confirm server/database configuration, route, session, and network connectivity |

## 10. Test Documentation

Use [HANAP_System_Test_Cases.csv](HANAP_System_Test_Cases.csv) as the system test-case table. For each execution, enter the result, status, tester, date, and corrective action in the blank columns.
`;

fs.writeFileSync(path.join(__dirname, 'HANAP_User_Manual.md'), manual, 'utf8');
console.log(`Generated ${cases.length} test cases and user manual.`);
