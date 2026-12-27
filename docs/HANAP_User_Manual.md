# Project HANAP User Manual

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
3. Student accounts should use an allowed `@my.cspc.edu.ph` address; faculty/staff accounts should use an allowed `@cspc.edu.ph` address.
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
