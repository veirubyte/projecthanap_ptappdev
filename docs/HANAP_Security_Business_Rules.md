# Project HANAP Security and Business Rules

This document lists security and business rules represented in Project HANAP's application code, routes, middleware, services, and configuration. It includes only system functionality or concepts implemented in the repository. Institutional procedures or controls that depend only on external policy and are not represented as application functionality are excluded.

## 1. Account and Identity

- Student registration uses `@my.cspc.edu.ph` and faculty/staff registration uses `@cspc.edu.ph`.
- Registration accepts only configured institutional domains and validates basic email syntax.
- Supported account roles include student, staff, guest, and administrator. Administrator is normalized from `administrator`; parent/guardian values are normalized to guest.
- Passwords must have at least 8 characters, uppercase and lowercase letters, a number, and a special character.
- Account passwords and applicable verification codes are hashed with bcrypt.
- Login uses a dummy bcrypt hash for account-not-found checks to reduce observable password-work timing differences.
- Standard account/password-reset flows are separate from protected administrative-account handling.
- Google OAuth sign-in is implemented as a login route and callback.

## 2. Authentication and Sessions

- Protected user features require an authenticated session.
- Administrator routes require an authenticated user with the administrator role.
- Standard dashboard and other routes that use `requireNonAdminAuth` or `denyAdmin` prevent administrator access.
- Unauthenticated browser requests are redirected to login; JSON requests receive an authentication response.
- Unauthorized non-admin requests to administrator routes receive access-denied handling.
- Sessions use the application's database-backed session store.
- Session cookies are HTTP-only and use `SameSite=Lax`; secure cookies are enabled for production.
- Session lifetime is configured for 7 days.
- A configured session secret is required in production; development can create a temporary random secret.
- Login and logout routes are implemented.

## 3. MFA and Password Reset

- MFA and password-reset codes are numeric 6-digit codes.
- Codes expire after 10 minutes.
- A code is limited to 5 verification attempts.
- Resend operations have a 30-second cooldown.
- MFA and reset codes are bcrypt-hashed in applicable stored records.
- MFA, MFA enable/disable, and password-reset email flows are implemented.
- Password reset includes request, resend, code verification, and password reset steps.
- Reset-facing interfaces use masked email addresses.

## 4. CSRF and State-Changing Requests

- State-changing requests use a session CSRF token.
- The token is generated cryptographically and compared using a timing-safe string comparison.
- Missing or invalid CSRF tokens are rejected.
- The login, register, logout, forgot-password, and reset endpoints are configured as CSRF exemptions where implemented.
- Report upload processing validates the CSRF token for multipart report requests.

## 5. Request Rate Limiting

- Login, registration, password reset, resend, and Google OAuth routes have application rate-limit middleware.
- The configured limits are:
  - Login: 60 requests per 15 minutes.
  - Registration: 30 requests per 60 minutes.
  - Password-reset/resend/verify/reset routes: 30 requests per 15 minutes.
  - Google OAuth: 30 requests per 15 minutes.
- Excess requests receive HTTP 429 and Retry-After information.
- Limiters are disabled in test mode.

## 6. Security Headers and Browser Protection

- Helmet provides application security headers.
- HSTS is enabled in production.
- A tailored Content Security Policy is configured for application assets and approved external style/script/icon resources.
- HTTP responses are compressed for applicable payloads.

## 7. Report Image Uploads

- A report supports up to 6 photos.
- Each uploaded file is limited to 5 MiB.
- Supported formats are JPEG/JPG, PNG, and WebP.
- Upload middleware checks declared MIME/extension values and image signatures.
- Uploaded files receive generated randomized filenames.
- Local/serverless upload locations are implemented by the application.

## 8. Lost and Found Reports

- Reports are classified as lost or found.
- Report submission requires the applicable report fields enforced by the form/controller.
- Reports can include item name, category, description, location, date/status where applicable, photos, custody mode, and private ownership-challenge fields.
- A report is associated with the authenticated reporting account.
- Report owners can view, edit, update status, and delete their reports through the corresponding routes.
- Administrators can manage reports, log office found items, edit reports, approve archive disposition, and export report data.
- Reports may be archived or dispositioned through the 60-day lifecycle/archive workflow.
- A daily lifecycle background job is implemented to evaluate stale-item lifecycle handling.

## 9. Ownership Verification and Claims

- Found/lost reports can define one or more private ownership questions and answers.
- Private answer and question values must be supplied together or left blank.
- The ownership match engine normalizes answers and calculates a confidence score.
- The private-challenge threshold is 75%.
- For found-item reports with a private challenge, a claim is restricted unless the match reaches the threshold.
- Lost-item reports receive advisory match scoring and are not blocked solely by the found-item strict threshold.
- Claimants can preview match scores.
- Claim submission stores or associates proof and match/statement details through the claim workflow.
- Claims can be filed, listed, opened, withdrawn/cancelled, and updated according to the claim routes.
- Eligible claim participants/finders or administrators can approve, reject, escalate, or update claim status.

## 10. Claim Chat

- Claim chat routes are implemented for authorized claim contexts.
- Participants can send messages in an authorized claim chat.
- Chat access uses application authentication and claim-context authorization.
- Claim chat phone-number masking is implemented for displayed chat content.
- Claim status and handover-related actions are available from the claim workflow.

## 11. Security Desk Handover

- Physical custody handover routes and terminals are implemented for administrators.
- Administrators can review handover claims and open a handover terminal.
- Administrators can confirm or reject physical handover.
- Administrator custody acceptance and office found-item logging routes are implemented.
- Custody receipt/acceptance fields are associated with applicable report/item records.

## 12. Administrative Functions

- Administrator dashboard, users, reports/archive, handover, analytics, and audit-log pages are implemented.
- Administrators can add directory users.
- Administrators can reset a user's quota.
- Administrators can change a user's role.
- Administrators can approve archive disposition individually or in batches.
- Report and audit-log CSV export routes are implemented.
- CSV export output sanitizes formula-like values.
- Audit logs are displayed and exported through administrator routes.

## 13. Account Settings

- Authenticated users can update allowed profile details.
- Authenticated users can update account security credentials.
- MFA enable/disable controls are implemented.
- Notification preferences can be updated.
- Account deletion is implemented for non-administrator accounts.

## 14. AI Assistant

- An authenticated floating HANAP AI Assistant widget is implemented.
- The assistant validates/limits message history and message content.
- The assistant sends requests to the configured Gemini integration.
- A built-in rule-based fallback is implemented when configured AI is unavailable or fails.
- The assistant's backend is restricted to its assistant routes and response handling.

## 15. Data and Application Handling

- Database operations use the application's database driver/parameterized query abstractions.
- Sessions are stored in the configured application session store.
- Application and database errors are passed through server error handling and presented through safe application error pages or JSON responses.
- Unknown application routes are handled by a not-found/error page.
- Public item images can be served from local/static storage or database-backed image fallback.
