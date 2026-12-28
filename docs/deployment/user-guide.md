# Project HANAP End-User Guide

This guide walks you through every common task in **Project HANAP** (`https://projecthanap-campus-system.vercel.app`) by goal, not by screen. It covers all user roles: **Students**, **Faculty and Staff**, **Campus Guests**, and **Administrators / Security Personnel**.

> Note: Screenshots below come from isolated QA test runs using invented sample accounts (`Ana Reyes`, `Marco Villanueva`, `Liza Bautista`, `Guest Visitor`, and `Admin Officer`).

---

## Task 1: Create your account and sign in for the first time

**Purpose:** Register an account appropriate for your role and sign in securely to access Project HANAP.

### Register as a Student or Staff member

1. Select **Create Account** on the top navigation bar (or **Don't have an account? Register** on the sign-in screen).
2. Confirm you are on the Student / Staff registration form. If the form shows Guest registration, select **Switch to Student / Staff Registration**.
3. Enter your full name, your CSPC email address (`@my.cspc.edu.ph` for students or `@cspc.edu.ph` for staff), and a strong password meeting the displayed complexity rules.
4. Select **Create Account**.

### Register as a Campus Guest

1. Select **Create Account**, then select **Switch to Guest Registration**.
2. Enter your full name, your external email address, and a strong password.
3. Select **Create Account**.

### Sign in (with optional Email MFA or Google)

1. Select **Sign In** from the top bar (or **Enter Project HANAP** on the landing page).
2. Choose **Institution** (students, staff, admins) or **Guest** (campus guests). If needed, use **Switch to Guest** or **Switch to Institution**.
3. Enter your registered email address and password, then select **Sign In to HANAP**. (Existing accounts can also select **Continue with Google** when enabled.)
4. If Email MFA is enabled on your account, open your email, enter the 6-digit verification code on the **Verify your sign-in** prompt, and select **Verify & Sign In**. If the code does not arrive, wait for the cooldown and select **Didn't receive the code? Resend verification code**.

![Student dashboard after first sign-in](../evidence/TC-004-student-login-success.png)

**Expected result:** You land on your role-appropriate **Dashboard** (students, staff, guests) or **Security Admin Dashboard** (administrators).

---

## Task 2: Browse and search the campus catalog

**Purpose:** Find out whether someone already posted your lost item or filed a matching lost notice before creating a duplicate report.

1. Select **Browse Catalog** in the top navigation bar (works whether you are signed in or not).
2. Type keywords (item name, brand, or location) in the search box (`Search campus items, locations...`).
3. Toggle **All**, **Lost**, or **Found** to narrow the report type.
4. Optionally choose a category from **All Categories** and a date window from **Any Time**.
5. Select **Filter** to update the list.
6. Select **View Details** on any card to inspect the full report.

![Filtered catalog showing Lost and Found Electronics items](../evidence/TC-024-student-populated-filter.png)

**Expected result:** The catalog updates to show only items matching your search text and filters.

---

## Task 3: Report a lost or found item

**Purpose:** Publish a lost or found item notice so the campus community and automated matcher can connect it with its owner.

1. Sign in as a student, staff member, or guest. (Guests can submit lost item notices; administrators log desk items from **+ Log Item** on the admin dashboard.)
2. Select **Report Item** in the navigation bar (or **Report Lost** / **Report Found** on your dashboard).
3. Choose **I Lost Something** or **I Found Something**.
4. Fill in the required fields: **Item Title**, **Category**, **Campus Location** (you can click quick-location chips such as **Main Library**, **ComLab 2**, **Canteen**, **Gym**, **Student Pavilion**, or **Guardhouse**), and **Description & Marks**.
5. Attach up to **6 photos** (`JPEG`, `PNG`, or `WebP`, **5 MB max per image**).
6. Optionally add **1 to 5 ownership verification questions** and their private answers (both fields must be filled for any question you add). Select **Add Another Question** to add more, or **Remove** to delete one.
7. Select **Submit & Match** to preview possible matches.
8. On the match-preview step, select **Back to edit report** to revise your draft (your inputs remain intact), or select **Post this item** to publish it.

![Report a Lost Item form with quick location chips, photo upload, and optional verification challenge](../evidence/TC-020-student-report-lost-form.png)

**Expected result:** Your new report is saved, redirects you back to **Dashboard**, and appears under **My Reports** and **Browse Catalog**.

---

## Task 4: Claim an item and coordinate in chat

**Purpose:** Prove ownership of a found item (or respond to a lost notice) and coordinate safe handover with the other party or Campus Security.

### Students and Staff (Peer or Security Handover)

1. Open the item from **Browse Catalog** by selecting **View Details**.
2. In **Verify Ownership**, answer the private verification question (or describe your proof of ownership, 1 to 500 characters).
3. On found items with a private challenge, review your **Campus Match Engine** confidence score. You need at least **75%** to submit a claim.
4. Select **Submit Claim**.
5. Open **Claims** in the top navigation bar to view **Claims Received** and **Claims You Filed**.
6. Select **Conversation** to open the claim chat thread. Phone numbers are masked automatically for privacy.
7. Inside the chat, post updates and use the available decision buttons when ready:
   - **Approve Claim** (accept the claim to coordinate pickup)
   - **Mark Returned** (close the case after handover)
   - **Escalate to Security** (route the claim to Campus Security for custody arbitration)
   - **Reject Claim** (decline an invalid claim)
8. To cancel your own pending claim, select **Withdraw** in **Claims** or **Withdraw Claim** on the item detail page.

![Item detail page showing 100% Campus Match Engine score and Submit Claim button](../evidence/TC-035-student-ownership-preview.png)

![Claims Resolution Hub showing pending claims with Withdraw and Conversation buttons](../evidence/TC-036-student-claims-hub.png)

![Success confirmation after approving a claim](../evidence/TC-045-staff-claim-approved.png)

### Campus Guests (Security Desk Routing)

1. Follow **Guest Claim Guide** (`/claims/guest-claim`) or the **Campus Guest? Route to Security** link on an item detail page.
2. Note the Case Reference number and visit the **CSPC Main Gate Security Office** (8:00 AM to 5:00 PM, Mon-Fri) with a valid government ID.
3. Describe the item's identifying features and sign the physical property release ledger when the officer completes your release.

**Expected result:** Claims move from `pending` to `approved`, `escalated`, `rejected`, or `returned`, and every status change updates both parties' claim hubs.

---

## Task 5: Manage your own reports and account settings

**Purpose:** Edit, close, or delete your submitted reports and keep your profile, password, MFA, notifications, and theme up to date.

### Update or close your reports

1. Select **My Reports** in the top navigation bar.
2. Locate your item card under **My Reported Items**.
3. Select **View Detail** to inspect it, **Edit** to update fields or masked verification answers, **Mark Returned** to close a resolved item, or the **Delete** (trash) icon to remove it permanently.

![My Reported Items screen showing Edit, Mark Returned, and Delete actions](../evidence/TC-028-student-my-reports.png)

### Update your profile, password, MFA, notifications, or theme

1. Select your name in the top-right account menu and open **Account Settings** (`/settings`).
2. Under **Personal Details**, update your name or phone number and select **Save Personal Details**.
3. Under **Security & Privacy**:
   - Change your password using **Update Password**.
   - Turn Email MFA on or off using **Enable Email MFA** or **Disable MFA** (requires your current password).
   - Non-admin accounts may permanently remove their account with **Delete Account**.
4. Open **Notification Details** to toggle claim, chat, and broadcast alerts, or toggle **Night Mode Theme** for dark mode.
5. Sign out safely using **Sign Out** in the account dropdown menu (this submits a CSRF-protected `POST` request).

**Expected result:** Changes save immediately and persist across future sign-ins.

---

## Task 6: Manage custody handovers, users, reports, and audit logs (Administrators)

**Purpose:** Verify and release physical items held at the Security Desk, manage user accounts, process 60-day archived reports, and review accountability logs.

1. Sign in with an administrator account to open **Security Admin Dashboard**.
2. **Intake and Handover:**
   - Select **+ Log Item** to record a found item surrendered directly at the Security Desk.
   - Open the **Posted Items**, **Guest Claims**, **Disputes**, or **Surrendered** tabs.
   - Select **Accept Item** to log physical custody receipt on a surrendered item (`custody_received_at` and `custody_received_by`).
   - Select **Handover ->** to open the **Custody Handover** terminal (`/admin/handover/:claimId`).
   - Check **both** verification boxes (`Physical item matches report description & identifiers` and `Claimant ownership statement confirmed in custody desk log`), then select **Confirm Release & Complete Handover** (or select **Reject Claim** -> **Confirm Rejection**).
3. **Manage Users:** Open **Users** in the admin bar to filter by **All**, **Students**, **Staff**, **Guests**, or **Admins**, select **Add User** to create accounts, adjust roles, reset quotas, and select **Save**.
4. **60-Day Archive & Campus Reports:** Open **Archive** (`/admin/reports`) to review the **60-Day Archive Queue**, **System Audit Trail**, and **All Campus Reports**, and select **Approve** on ready dispositions or export CSV ledgers.
5. **Analytics & Audit Logs:** Open **Analytics & P2P** to compare peer-to-peer vs. centralized desk resolution metrics, and open **Audit Logs** to review chronological security records.

![Security Admin Dashboard showing Physical Custody, Guest Claims, Disputes, and Overdue Archive tabs](../evidence/TC-066-retest-1440.png)

![Custody Handover terminal with both verification checkboxes checked and Confirm Release button](../evidence/TC-103-admin-guest-terminal.png)

**Expected result:** Completed handovers mark the claim and item `returned` atomically and record an entry in `audit_logs`. Unchecked verification boxes or unreceived `security_desk` items are rejected (`422`) with zero database changes.

---

## Troubleshooting

| Problem | Likely Cause | How to Fix It |
|---|---|---|
| Redirected to **Sign in required** modal when opening `/dashboard` or `/claims` | You are signed out or your 7-day session expired. | Select **Continue to Sign In** and log in again. |
| "Invalid email or password" on sign-in | Wrong credentials, wrong tab (**Institution** vs. **Guest**), or unregistered email. | Confirm the correct tab, re-enter your email and password, or select **Forgot Password?**. |
| Photo upload rejected when reporting an item | File is over **5 MB**, unsupported format, or more than 6 photos. | Compress/resize to 5 MB or less, convert to `JPEG`, `PNG`, or `WebP`, and retry. Your draft form fields stay intact. |
| Cannot submit a claim on a found item | Your verification answer scored below the **75%** match threshold. | Check the exact detail requested by the finder and refine your answer with clear identifying marks. |
| Verification checkboxes blocked on **Custody Handover** | One or both checkboxes are unchecked, or a `security_desk` found item has not been logged as received. | Return to **Security Admin Dashboard** to click **Accept Item** first, then check both boxes on the handover terminal. |
| Received `403` error when submitting a form or signing out | Missing/expired CSRF token or trying to access a page restricted to another role. | Refresh the page to obtain a fresh CSRF token, or sign in with an account holding the required role. |
| AI Assistant asks you to sign in again | Your session expired while browsing. | Sign in again and reopen the HANAP AI Assistant widget. |
| Email MFA or password reset code did not arrive | Spam filter delay, cooldown window, or SMTP unconfigured in local dev. | Check Spam/Junk, wait for the resend timer, and select **Resend verification code**. |
