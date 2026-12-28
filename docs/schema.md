# Project HANAP Database Schema

- **Source of Truth:** [`../db/schema.sql`](../db/schema.sql) (MySQL / MariaDB `10.4.32-MariaDB`, database `project_hanap`, 12 tables, 80 columns)
- **Production PostgreSQL Counterpart:** [`../supabase_schema.sql`](../supabase_schema.sql) (see [PostgreSQL Parity Notes](#postgresql-parity-notes) below)
- **Incremental Migration:** [`../migrations/add_custody_receipt_columns.sql`](../migrations/add_custody_receipt_columns.sql)

Every table and column listed below comes directly from `db/schema.sql`. Retention values reflect current application behavior and `services/lifecycle.js` (60-day stale report archiving); formal institutional purge policies beyond app behavior are noted where unconfigured.

## 1. `account_roles`

Lookup table of supported user role codes (`student`, `staff`, `guest`, `admin`, `legacy_institutional`).

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `account_roles.id` | `int(10) UNSIGNED` | Primary key (AUTO_INCREMENT). | Yes | Permanent reference data |
| `account_roles.role_code` | `varchar(32)` | Unique machine-readable role identifier (e.g., `student`, `staff`, `guest`, `admin`). | Yes | Permanent reference data |
| `account_roles.display_name` | `varchar(64)` | Human-readable role label displayed in the UI. | Yes | Permanent reference data |

## 2. `audit_logs`

Chronological record of administrative actions for accountability and security review.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `audit_logs.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Retained until admin user deleted (cascade) or manual archive |
| `audit_logs.admin_id` | `int(11)` | FK to `users.id` (`ON DELETE CASCADE`) identifying the acting administrator. | Yes | Retained until admin user deleted (cascade) or manual archive |
| `audit_logs.action_description` | `varchar(255)` | Short summary of the administrative action performed. | Yes | Retained until admin user deleted (cascade) or manual archive |
| `audit_logs.ip_address` | `varchar(45)` | Client IPv4/IPv6 address captured at action time. | No | Retained until admin user deleted (cascade) or manual archive |
| `audit_logs.timestamp` | `timestamp` | UTC/server timestamp when the entry was recorded (`DEFAULT current_timestamp()`). | Yes | Retained until admin user deleted (cascade) or manual archive |

## 3. `claims`

Ownership claims filed by users against lost or found item reports.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `claims.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Retained until parent item or claimant deleted (cascade) |
| `claims.item_id` | `int(11)` | FK to `item_reports.id` (`ON DELETE CASCADE`) for the claimed report. | Yes | Retained until parent item deleted (cascade) |
| `claims.claimant_id` | `int(11)` | FK to `users.id` (`ON DELETE CASCADE`) for the user submitting the claim. | Yes | Retained until claimant account deleted (cascade) |
| `claims.proof_details` | `text` | Ownership proof statement submitted with the claim (validated 1 to 500 chars on submit). | Yes | Retained until parent item or claimant deleted (cascade) |
| `claims.status` | `enum('pending','approved','rejected','escalated','returned')` | Current claim lifecycle state (`DEFAULT 'pending'`). | No | Retained until parent item or claimant deleted (cascade) |
| `claims.created_at` | `timestamp` | Timestamp when the claim was created (`DEFAULT current_timestamp()`). | Yes | Retained until parent item or claimant deleted (cascade) |

## 4. `claim_messages`

Direct peer-to-peer and security-escalated coordination messages tied to a claim thread.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `claim_messages.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Retained until parent claim or sender deleted (cascade) |
| `claim_messages.claim_id` | `int(11)` | FK to `claims.id` (`ON DELETE CASCADE`) identifying the conversation thread. | Yes | Retained until parent claim deleted (cascade) |
| `claim_messages.sender_id` | `int(11)` | FK to `users.id` (`ON DELETE CASCADE`) identifying the message author. | Yes | Retained until sender account deleted (cascade) |
| `claim_messages.message` | `text` | Message body stored for the claim thread. | Yes | Retained until parent claim or sender deleted (cascade) |
| `claim_messages.sent_at` | `timestamp` | Timestamp when the message was posted (`DEFAULT current_timestamp()`). | Yes | Retained until parent claim or sender deleted (cascade) |

## 5. `departments`

Lookup table of campus colleges, offices, and departments assignable to user profiles.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `departments.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Permanent reference data |
| `departments.name` | `varchar(255)` | Unique department or college name. | Yes | Permanent reference data |

## 6. `item_reports`

Core table storing lost and found property reports, optional verification challenges, and Security Desk custody receipt metadata.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `item_reports.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Active until returned/deleted; stale active items flagged at 60 days |
| `item_reports.user_id` | `int(11)` | FK to `users.id` (`ON DELETE CASCADE`) identifying the reporter. | Yes | Deleted when reporter account is deleted (cascade) |
| `item_reports.report_type` | `enum('lost','found')` | Distinguishes a lost-item notice from a found-item posting. | Yes | Same as report row |
| `item_reports.item_name` | `varchar(100)` | Short title of the reported item. | Yes | Same as report row |
| `item_reports.category` | `varchar(50)` | Item category (validated against the allowed category list in `lib/validation.js`). | Yes | Same as report row |
| `item_reports.description` | `text` | Detailed description, color, marks, and identifiers. | Yes | Same as report row |
| `item_reports.location_found_lost` | `varchar(150)` | Campus building, room, or area where the item was lost or found. | Yes | Same as report row |
| `item_reports.image_path` | `varchar(255)` | Optional cover image path for legacy/single-image lookup. | No | Same as report row |
| `item_reports.status` | `enum('active','claimed','returned','archived','pending_review')` | Current report lifecycle state (`DEFAULT 'active'`). | No | Same as report row; archived after 60 days of inactivity |
| `item_reports.date_reported` | `timestamp` | Timestamp when the report was submitted (`DEFAULT current_timestamp()`). | Yes | Same as report row |
| `item_reports.secret_challenge` | `text` | Optional private verification question(s) shown to claimants. | No | Same as report row |
| `item_reports.custody_mode` | `enum('peer_meetup','security_desk')` | Selected handover channel (`DEFAULT 'peer_meetup'`). | No | Same as report row |
| `item_reports.secret_answer` | `text` | Optional hashed ownership verification answer(s) (`hanap-scrypt-v1`, serialized). | No | Same as report row; never exposed to claimants |
| `item_reports.custody_received_at` | `timestamp` | Timestamp when Security Desk logged physical custody receipt of a found item. | No | Same as report row |
| `item_reports.custody_received_by` | `int(11)` | FK to `users.id` (`ON DELETE SET NULL`) for the admin/officer who received custody. | No | Set to NULL if receiving user account is deleted |

## 7. `item_report_images`

Supports multiple uploaded photos per item report, including Base64 fallback data for serverless hosting.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `item_report_images.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Retained until parent report deleted (cascade) |
| `item_report_images.report_id` | `int(11)` | FK to `item_reports.id` (`ON DELETE CASCADE`) linking photo to report. | Yes | Deleted when parent report is deleted (cascade) |
| `item_report_images.image_path` | `varchar(255)` | Stored path/filename served under `/uploads/:filename`. | Yes | Same as image row |
| `item_report_images.file_data` | `longtext` | Optional Base64-encoded image payload for serverless deployments without persistent disks. | No | Same as image row |
| `item_report_images.is_primary` | `tinyint(1)` | Flag marking the cover thumbnail (`DEFAULT 0`). | Yes | Same as image row |
| `item_report_images.sort_order` | `smallint(5) UNSIGNED` | Display ordering index within a report gallery (`DEFAULT 0`). | Yes | Same as image row |
| `item_report_images.created_at` | `timestamp` | Timestamp when the image record was created (`DEFAULT current_timestamp()`). | Yes | Same as image row |

## 8. `password_resets`

Single active password-recovery record per user holding a hashed 6-digit one-time code and rate-limit counters.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `password_resets.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Overwritten on resend; deleted on user removal (cascade) |
| `password_resets.user_id` | `int(11)` | Unique FK to `users.id` (`ON DELETE CASCADE`) for the account requesting reset. | Yes | Deleted when user account is deleted (cascade) |
| `password_resets.code_hash` | `varchar(255)` | Hashed one-time recovery verification code. | No | Cleared/expired after use or expiry window |
| `password_resets.expires_at` | `datetime` | Expiration timestamp for the active recovery code. | No | Cleared/expired after use or expiry window |
| `password_resets.attempts` | `tinyint(4)` | Failed verification attempt counter (`DEFAULT 0`). | Yes | Reset when a new code is issued |
| `password_resets.last_sent_at` | `timestamp` | Last send timestamp used for resend cooldown enforcement. | No | Same as reset row |
| `password_resets.created_at` | `timestamp` | Timestamp when the reset record was created (`DEFAULT current_timestamp()`). | Yes | Same as reset row |

## 9. `report_matches`

Stores automated candidate pairings between lost and found item reports with a confidence score and explanation.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `report_matches.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Retained until either linked report deleted (cascade) |
| `report_matches.lost_report_id` | `int(11)` | FK to `item_reports.id` (`ON DELETE CASCADE`), unique with `found_report_id`. | Yes | Deleted when linked lost report is deleted (cascade) |
| `report_matches.found_report_id` | `int(11)` | FK to `item_reports.id` (`ON DELETE CASCADE`), unique with `lost_report_id`. | Yes | Deleted when linked found report is deleted (cascade) |
| `report_matches.confidence` | `smallint(5) UNSIGNED` | Match confidence score stored as an unsigned integer. | Yes | Same as match row |
| `report_matches.explanation` | `varchar(500)` | Short human-readable reason for the suggested match. | Yes | Same as match row |
| `report_matches.created_at` | `timestamp` | Timestamp when the match record was generated (`DEFAULT current_timestamp()`). | Yes | Same as match row |

## 10. `users`

Registered student, staff, campus guest, and administrator accounts, plus notification and OAuth linkage fields.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `users.id` | `int(11)` | Primary key (AUTO_INCREMENT). | Yes | Retained until account deletion |
| `users.role_id` | `int(10) UNSIGNED` | FK to `account_roles.id` assigning the user's access role. | Yes | Retained until account deletion |
| `users.full_name` | `varchar(150)` | User's display name. | Yes | Retained until account deletion |
| `users.email` | `varchar(150)` | Unique account email address (institutional domain validated on signup). | Yes | Retained until account deletion |
| `users.password_hash` | `varchar(255)` | `bcrypt` hashed password (never plaintext). | Yes | Retained until account deletion |
| `users.created_at` | `timestamp` | Account creation timestamp (`DEFAULT current_timestamp()`). | Yes | Retained until account deletion |
| `users.phone_number` | `varchar(50)` | Optional contact phone number (masked in claim chats). | No | Retained until updated or account deleted |
| `users.student_id` | `varchar(50)` | Optional institutional student/ID identifier. | No | Retained until updated or account deleted |
| `users.department_id` | `int(11)` | Optional FK to `departments.id` (`ON DELETE SET NULL ON UPDATE CASCADE`). | No | Set to NULL if department deleted |
| `users.mfa_enabled` | `tinyint(1)` | Flag indicating whether Email MFA is enabled (`DEFAULT 0`). | Yes | Retained until account deletion |
| `users.notify_claims` | `tinyint(1)` | Claim update notification preference (`DEFAULT 1`). | Yes | Retained until account deletion |
| `users.notify_chat` | `tinyint(1)` | Chat message notification preference (`DEFAULT 1`). | Yes | Retained until account deletion |
| `users.notify_broadcasts` | `tinyint(1)` | Campus broadcast notification preference (`DEFAULT 1`). | Yes | Retained until account deletion |
| `users.google_id` | `varchar(255)` | Optional unique Google OAuth 2.0 subject identifier. | No | Retained until unlinked or account deleted |
| `users.avatar_url` | `text` | Optional profile avatar URL. | No | Retained until updated or account deleted |

## 11. `user_mfa`

Per-user Email MFA enrollment state, active hashed one-time verification code, expiry, and attempt counter.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `user_mfa.user_id` | `bigint(20) UNSIGNED` | Primary key identifying the user account. | Yes | Retained while account exists (no FK constraint in `db/schema.sql`) |
| `user_mfa.enabled` | `tinyint(1)` | MFA active status flag (`DEFAULT 0`). | Yes | Same as row |
| `user_mfa.code_hash` | `varchar(60)` | `bcrypt` hash of the active 6-digit MFA code. | No | Cleared/overwritten on verification or expiry |
| `user_mfa.code_expires_at` | `datetime` | Expiration timestamp for the active MFA code. | No | Cleared/overwritten on verification or expiry |
| `user_mfa.attempts` | `tinyint(3) UNSIGNED` | Failed MFA verification attempt counter (`DEFAULT 0`). | Yes | Reset when a new code is issued |
| `user_mfa.last_sent_at` | `datetime` | Timestamp of the last MFA code send for resend cooldown. | No | Same as row |

## 12. `user_sessions`

Database-backed Express session store ensuring active logins survive server restarts and serverless cold starts.

| Table.column | Type | Purpose | Required | Retention |
|---|---|---|---|---|
| `user_sessions.sid` | `varchar(128)` | Primary key storing the Express session identifier. | Yes | Deleted on logout or after `expires_at` cleanup |
| `user_sessions.sess` | `longtext` (`CHECK json_valid(sess)`) | JSON-serialized session payload (user session ID, CSRF token, flash state). | Yes | Deleted on logout or after `expires_at` cleanup |
| `user_sessions.expires_at` | `timestamp` | Indexed session expiration timestamp (7-day default cookie lifetime). | Yes | Deleted on logout or expired-row purge |

## PostgreSQL Parity Notes

Production runs on Supabase PostgreSQL using [`../supabase_schema.sql`](../supabase_schema.sql). Key differences relative to `db/schema.sql`:

- `supabase_schema.sql` enables Row Level Security (RLS) on all 11 defined public tables, revokes direct `anon`/`authenticated`/`PUBLIC` PostgREST grants, and restricts access to backend `postgres` and `service_role` roles.
- `supabase_schema.sql` widens `item_reports.item_name` to `VARCHAR(150)`, `item_reports.category` to `VARCHAR(64)`, and `user_mfa.code_hash` to `VARCHAR(255)`, uses `TIMESTAMPTZ` and `JSONB` (`user_sessions.sess`), and declares `user_mfa.user_id` as `INT` referencing `public.users(id) ON DELETE CASCADE`.
- `report_matches` is defined in `db/schema.sql` (MySQL/MariaDB) and is not currently declared in `supabase_schema.sql`.
