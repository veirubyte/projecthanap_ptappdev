# Part C — Defect Log

DEF-001 through DEF-005 were reported during the initial QA run on 2026-12-18. DEF-006's discovery date, build, and environment were not supplied. The sheet does not record the initial build SHA, browser version, operating system, or deployment target for DEF-001 through DEF-005; those values are marked unrecorded rather than inferred. Fix references for DEF-002 and DEF-003 are included separately from their original build.

## Summary Table

| ID | Title | Severity | Priority | Status | Assigned |
|---|---|---|---|---|---|
| DEF-006 | Non-guest claimants assigned guest-style G-prefixed ticket/case identifiers in custody handover terminal | Minor | P3 | Open | Development Team |
| DEF-005 | Logout menu failure | Minor | P3 | Open | Development Team |
| DEF-004 | Admin Audits navigation clipped | Minor | P3 | Open | Development Team |
| DEF-003 | Match-preview return clears report | Minor | P3 | Open | Development Team |
| DEF-002 | Assistant CSRF error on expired session | Major | P2 | Open | Development Team |
| DEF-001 | Oversized photo upload loses form | Major | P2 | Open | Development Team |

## DEF-006 — Non-guest claimant assigned guest-style ticket/case identifier

- **ID:** DEF-006
- **Title:** Non-guest claimants assigned guest-style G-prefixed ticket/case identifiers in custody handover terminal
- **Found by:** Not recorded.
- **Test case:** TC-103 (H-15)
- **Build:** Not recorded.
- **Environment:** Browser-based custody handover; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as the invented account `admin1@my.cspc.edu.ph` (Admin).
2. Use a submitted claim/handover belonging to the invented non-guest claimant `student1@my.cspc.edu.ph` (Student).
3. Open the custody handover terminal for that claim and inspect the generated ticket/case identifier displayed for the claimant.

### ACTUAL
The non-guest claimant receives a guest-style identifier with the `G-` prefix, misleadingly identifying the claimant's role.

### EXPECTED
The `G-` prefix is reserved exclusively for guest claimants. Non-guest claimants receive a distinct, role-appropriate prefix.

- **Severity:** Minor — the identifier misrepresents the claimant role; the supplied report does not indicate that it blocks the handover or exposes data.
- **Priority:** P3 — fix if time allows, per the supplied rubric.
- **Traces to:** TC-103 (H-15); FR-07 (closest SRS custody-tracking requirement; it does not define claimant-role prefixes).
- **Evidence:** `docs/evidence/TC-103-ticket-prefix.png`
- **Assigned:** Development Team
- **Status:** Open
- **Retest:** Verify the identifier for `guest`, `student1@my.cspc.edu.ph`, and `staff1@my.cspc.edu.ph`; confirm `G-` is used only for the guest and each non-guest role receives its distinct role-appropriate prefix.

## DEF-005 — Logout menu failure

- **ID:** DEF-005
- **Title:** User Dropdown Menu / Logout marked as failed
- **Found by:** Janel / Mherl, 2026-12-18
- **Test case:** TC-086 (F3.2-03)
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded.
- **Environment:** Browser-based QA; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as the invented account `student1@my.cspc.edu.ph` (Student).
2. Click `#userMenuBtn` to open `#userMenuDropdown`.
3. Select Logout and check the session and the next request to `/dashboard`.

### ACTUAL
The User Dropdown Menu / Logout flow was marked FAIL during the initial pass. The sheet records no further symptom details.

### EXPECTED
The menu opens and exposes Logout. Logout returns a redirect to `/login`, clears the `connect.sid` cookie, and a subsequent `/dashboard` request redirects to login.

- **Severity:** Minor — assigned as supplied; the reported failure is limited to the account-menu/logout interaction. The exact symptom and workaround require retest.
- **Priority:** P3 — fix if time allows, per the supplied rubric.
- **Traces to:** TC-086 (F3.2-03).
- **Evidence:** `docs/evidence/DEF-005.png`
- **Assigned:** Development Team
- **Status:** Open
- **Retest:** Required. Record the exact menu behavior, redirect status, cookie state, and protected-route result.

## DEF-004 — Admin Audits navigation clipped

- **ID:** DEF-004
- **Title:** Admin navigation bar clips the Audits button
- **Found by:** Rendon, 2026-12-18
- **Test case:** TC-066 (F7.1-01)
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded.
- **Environment:** Browser-based Admin UI review; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as the invented account `admin1@my.cspc.edu.ph` (Admin).
2. Open `/admin/dashboard` at desktop width and inspect the Admin navigation bar.
3. Attempt to view and select the Audits button; repeat at a mobile viewport.

### ACTUAL
The Audits button is not fully shown and is clipped. The desktop navigation is horizontally scrollable with a hidden scrollbar; the mobile navigation has not been checked.

### EXPECTED
The complete Audits label and its hit target are visible and operable without clipping at desktop and mobile widths.

- **Severity:** Minor — the navigation control is visually clipped, but the desktop navigation can be horizontally scrolled.
- **Priority:** P3 — fix if time allows, per the supplied rubric.
- **Traces to:** TC-066 (F7.1-01).
- **Evidence:** `docs/evidence/DEF-004.png`
- **Assigned:** Development Team
- **Status:** Open
- **Retest:** Required at desktop and mobile widths; record the viewport dimensions and verify the control is fully visible and clickable.

## DEF-003 — Match-preview return clears report

- **ID:** DEF-003
- **Title:** Returning from a matched item loses the report draft
- **Found by:** Janel / Mherl, 2026-12-18
- **Test case:** TC-033 (F4.2-01)
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded. Fix reference: `main` at `90b312b`, 2026-12-19.
- **Environment:** Browser-based report/match-preview flow; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as the invented account `student1@my.cspc.edu.ph` (Student).
2. Open `/items/new` and enter `Blue notebook`, category `Books & Documents`, location `Main Library`, and description `Blue cover; O'Brien label`.
3. Run match preview, open a matched item from `#reportMatchOverlay`, then choose “Back to High Match Items.”

### ACTUAL
On the initially tested build, returning redirected to the report page and cleared the previously entered details instead of restoring the match list and draft.

### EXPECTED
The return action restores the match list and all entered report values; it does not submit or duplicate the report.

- **Severity:** Minor — the user can re-enter the report, but the navigation loses entered work.
- **Priority:** P3 — fix if time allows, per the supplied rubric.
- **Traces to:** TC-033 (F4.2-01).
- **Evidence:** `docs/evidence/DEF-003.png`
- **Assigned:** Development Team
- **Status:** Open
- **Retest:** Fix is reported implemented on `main` at `90b312b` (2026-12-19). Retest with the database-backed report/match flow before closing.

## DEF-002 — Assistant CSRF error on expired session

- **ID:** DEF-002
- **Title:** Assistant shows a CSRF error after the session expires
- **Found by:** Janel / Mherl, 2026-12-18
- **Test case:** TC-063 (F3.3-04)
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded. Fix reference: `main` at `90b312b`, 2026-12-19.
- **Environment:** Browser-based signed-in AI Assistant; browser/version, OS, and deployment target not recorded.

### STEPS TO REPRODUCE
1. Sign in as the invented account `student1@my.cspc.edu.ph` (Student) and open the HANAP AI Assistant.
2. Expire the session by logging out in the same browser.
3. Submit a valid help prompt through the still-open assistant.

### ACTUAL
The assistant displays `Invalid or missing CSRF token.` instead of the session-expired sign-in message.

### EXPECTED
The request returns HTTP 401 with a structured `AUTH_REQUIRED` response. The assistant displays `Please sign in to use the HANAP assistant.` and a clickable Sign In button matching `.hanap-assistant__signin-*`.

- **Severity:** Major — the assistant’s session-expiry flow fails and does not provide the required sign-in recovery.
- **Priority:** P2 — fix this sprint, per the supplied rubric.
- **Traces to:** TC-063 (F3.3-04); no matching AI Assistant requirement is currently listed in the SRS.
- **Evidence:** `docs/evidence/DEF-002.png`
- **Assigned:** Development Team
- **Status:** Open
- **Retest:** Fix is reported implemented on `main` at `90b312b` (2026-12-19). DB retest is pending; verify HTTP 401, response code, message, and clickable Sign In button before closing.

## DEF-001 — Oversized photo upload loses form

- **ID:** DEF-001
- **Title:** Oversized photo upload interrupts report submission and loses form data
- **Found by:** Janel / Mherl, 2026-12-18
- **Test case:** TC-031 (F4.1-03)
- **Build:** Initial QA build, 2026-12-18; commit SHA not recorded.
- **Environment:** Browser-based report submission; browser/version, OS, and deployment target not recorded. The observed 413 may be returned by the deployment platform before the app handles the request.

### STEPS TO REPRODUCE
1. Sign in as the invented account `student1@my.cspc.edu.ph` (Student).
2. Open `/items/new` and fill in a lost-item report, for example title `Blue notebook`, category `Books & Documents`, location `Main Library`, and description `Blue cover; O'Brien label`.
3. Attach a photo larger than 5 MB and submit the report.

### ACTUAL
The upload triggers HTTP 413 `FUNCTION_PAYLOAD_TOO_LARGE`, shows an error page, interrupts submission, and loses the previously entered report details.

### EXPECTED
The upload is rejected with a clear size-limit message in the report form; previously entered fields remain available for correction, and no partial report or upload is stored.

- **Severity:** Major — submission fails and only unsaved form input is lost; the browser size check/compression provide a workaround, consistent with the supplied sheet.
- **Priority:** P2 — fix this sprint, per the supplied rubric.
- **Traces to:** TC-031 (F4.1-03); H-02.
- **Evidence:** `docs/evidence/DEF-001.png`
- **Assigned:** Development Team
- **Status:** Open
- **Retest:** Normal browser flow is partially mitigated by the >5 MB check, compression, and 3.8 MB limit (H-02). Retest the normal flow and a direct oversized request; verify a form-level error, preserved fields, no partial upload, and no platform 413 page.

## Defect Counts

| Measure | Count |
|---|---:|
| Total defects | 6 |
| Critical | 0 |
| Major | 2 |
| Minor | 4 |
| Trivial | 0 |
| P1 | 0 |
| P2 | 2 |
| P3 | 4 |
| P4 | 0 |
