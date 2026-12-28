# Lab 1.1 requirement references

The QA workbook, repository SRS and group midterm paper use different numbers for the same features. For example, registration is QA FR-03, SRS FR-01 and Round 1 FR-01. Match by feature before using an ID. The [manual cases](test-cases.md) cite SRS numbers. The [103-case register](HANAP_System_Test_Cases.csv) uses the case IDs below. A mapping identifies the scenario, while the result and evidence establish what ran.

## QA workbook

The [Traceability List](https://docs.google.com/spreadsheets/d/14PT0FMeLz5Ri9kBN1aQ8jOTzSkR2y6WiFH3ZRod9Bx0/edit?gid=410245246#gid=410245246) assigns all 20 entries Must priority. The [repository SRS](../REQUIREMENTS.md) does not assign priorities. Related SRS entries cover only the stated overlap.

| QA ID | Requirement | Priority | Test cases | Related SRS |
|---|---|---|---|---|
| FR-01 | Public landing page display and navigation to login/registration | Must | TC-001, TC-002 | — |
| FR-02 | User authentication, Google OAuth sign-in, and logout | Must | TC-004, TC-005, TC-006, TC-007, TC-008, TC-086 | FR-02, FR-03 |
| FR-03 | Institutional account registration (@my.cspc.edu.ph / @cspc.edu.ph) | Must | TC-009, TC-010, TC-011, TC-012 | FR-01 |
| FR-04 | Password recovery, reset code verification, and password update | Must | TC-013, TC-014, TC-015, TC-016, TC-017 | FR-02 (related) |
| FR-05 | Authenticated user dashboard with summary cards, feeds, and quick actions | Must | TC-018, TC-019, TC-020 | FR-04 |
| FR-06 | Item catalog browsing, type/category filtering, search, and detail navigation | Must | TC-022, TC-023, TC-024, TC-025, TC-026, TC-027 | FR-09 |
| FR-07 | Lost and found item reporting, photo upload, verification challenge, and match preview | Must | TC-028, TC-029, TC-030, TC-031, TC-032, TC-033, TC-090 | FR-05, FR-06, FR-07 |
| FR-08 | Item details viewing, ownership match preview, claim submission, and guest claim guide | Must | TC-034, TC-035, TC-036, TC-037, TC-038, TC-065 | FR-05, FR-08 |
| FR-09 | Claims Hub management, claim chat messaging, and claim status lifecycle (approve/reject/escalate) | Must | TC-039, TC-040, TC-041, TC-043, TC-045, TC-046, TC-047, TC-048, TC-093 | FR-08, FR-10 |
| FR-10 | My Reports viewing, editing, status updates, and deletion | Must | TC-049, TC-050, TC-051, TC-052, TC-053 | FR-08, FR-10 |
| FR-11 | User profile, password security, MFA enrollment/removal, notifications, and account deletion | Must | TC-056, TC-057, TC-058, TC-059, TC-060, TC-061 | NFR-01 (passwords) |
| FR-12 | HANAP AI Assistant widget, help responses, and expired-session handling | Must | TC-062, TC-063, TC-094 | — |
| FR-13 | Admin dashboard, custody intake, office turn-in logging, and physical handover terminal | Must | TC-066, TC-067, TC-068, TC-069, TC-070, TC-071, TC-072, TC-103 | FR-07, FR-08 |
| FR-14 | Admin user directory, 60-day report archive, custody analytics, and audit log exports | Must | TC-073, TC-074, TC-075, TC-076, TC-077, TC-078, TC-079, TC-080, TC-081, TC-082, TC-083 | FR-04 (access) |
| NFR-01 | Role-based access control, route protection, CSRF-safe logout, and account enumeration defense | Must | TC-042, TC-055, TC-084, TC-085, TC-091, TC-095 | FR-03, FR-04 |
| NFR-02 | Data privacy, phone masking, AI privacy guardrails, and protected challenge answer storage | Must | TC-044, TC-054, TC-064, TC-099 | — |
| NFR-03 | Handover verification protocol enforcement and atomic concurrency control | Must | TC-089, TC-092 | FR-07, FR-10 |
| NFR-04 | Safe error handling, custom 404 pages, and accurate API 404 diagnostics | Must | TC-087, TC-088, TC-100 | — |
| NFR-05 | Responsive layout across viewports, theme persistence, form draft recovery, and UI controls | Must | TC-003, TC-021, TC-096, TC-097, TC-098 | NFR-05 |
| NFR-06 | Claims list query performance and keyboard/assistive technology accessibility | Must | TC-101, TC-102 | NFR-03, NFR-05 (related) |

## Group midterm paper

Project HANAP, Group 1, 19 September 2026, pp. 6–11. Numbers in the right column are TC suffixes. These references preserve distinct Round 1 requirements where the current workbook combines several features. Priority labels do not appear in this section of the paper.

| Round 1 ID | Feature | Related cases or scope limit |
|---|---|---|
| FR-01 | Domain-Aware Account Registration | 09–12 |
| FR-02 | Session Authentication & Email MFA | 04–07, 58–59 |
| FR-03 | Role-Based Access Control (RBAC) | 42, 55, 84–85 |
| FR-04 | Parent/Guardian Student Linkage | No direct case for guardian linkage |
| FR-05 | Lost and Found Item Reporting | 28–31 |
| FR-06 | Secret Verification Challenges | 32, 54, 99 |
| FR-07 | Multi-Filter Search Catalog | 22–27 |
| FR-08 | Personal Report Management | 49–53 |
| FR-09 | Campus Match Engine & Live Score Preview | 35, 37 |
| FR-10 | Anti-Fraud Claim Threshold Enforcement | 36–37 |
| FR-11 | Peer-to-Peer (P2P) Claim Chat & Contact Masking | 40, 43–44 |
| FR-12 | Claim Lifecycle & Security Escalation | 41, 45–48, 93 |
| FR-13 | Physical Custody Intake & Handover Terminal | 67–72, 89, 92, 103 |
| FR-14 | Automated 60-Day Stale Item Archiving | 77–78 (review only) |
| FR-15 | Batch Disposition & CSV Export | 79–80 |
| FR-16 | User Directory & Quota Management | 73–76 |
| FR-17 | Analytics & Security Audit Logging | 81–83 |
| FR-18 | HANAP AI Assistant | 62–64, 94 |
| NFR-01 | Password & Credential Security | 57–59 and TC-009 storage check |
| NFR-02 | SQL Injection Prevention | No dedicated SQL parameterization test |
| NFR-03 | CSRF & HTTP Header Hardening | 91 (logout only) |
| NFR-04 | Brute-Force & Abuse Rate Limiting | No direct rate-limit test |
| NFR-05 | Personal Data Privacy | 44, 54, 64, 99 |
| NFR-06 | Performance & Real-Time Responsiveness | 35, 101 (local database benchmark only) |
| NFR-07 | Transactional Data Integrity | 92–93 |
| NFR-08 | Responsive UI & Theme Accessibility | 03, 21, 66, 97, 102 |
| NFR-09 | Upload Safety & Storage Constraints | 31, 90 |
| NFR-10 | Graceful Service Degradation | 63 (fallback only) |

## AI assistance and verification

The [development disclosure](../../README.md#16-ai-assistance-disclosure) describes the work by topic. The following local index uses that disclosure. AI-01 through AI-04 are retrospective topic references because the original numbers were unavailable. AI-05 through AI-08 record the Codex-assisted changes and checks on 28 December 2026. The embedded assistant is a product feature and has its own tests.

| Local ID | Disclosed work | Independent acceptance check | Evidence |
|---|---|---|---|
| AI-01 | Responsive styling | TC-003 and TC-066. At each tested width, the user can reach the primary action and the admin can read the Audits link. | [Mobile](../evidence/TC-066-retest-390.png) and [desktop](../evidence/TC-066-retest-1024.png) |
| AI-02 | Asynchronous database queries | TC-028 and TC-045. A saved report appears in My Reports and a claim decision reaches the claimant. TC-092 also checks rollback. | [Report](../evidence/TC-028-student-my-reports.png), [notification](../evidence/TC-045-student-notified.png), [H-04 tests](lab11-retest.txt) |
| AI-03 | Ownership matching | TC-035 and TC-036. Three correct answers out of four reach the 75% threshold. Two of four fall below it. | [Preview](../evidence/TC-035-student-ownership-preview.png) and [H-11 threshold test](lab11-retest.txt) |
| AI-04 | Scaffolding | TC-084 and TC-085. A student cannot open the admin page and an anonymous user cannot open the dashboard. | [Denied](../evidence/TC-084-student-admin-denied.png) and [login](../evidence/TC-085-Dashboard-sign-in-required.jpg) |
| AI-05 | Upload recovery, PR #80 | TC-031 and TC-090. Reject excess size, preserve draft values on 413 and save only on explicit retry. | [Local create and edit](../evidence/TC-031-090-upload-retest.txt), [Hosted 413](../evidence/TC-090-hosted.txt) |
| AI-06 | Authentication and API feedback, PRs #81 and #82 | TC-005, TC-095 and TC-100. Compare status, login alerts, access and response format. | [Run 1](../evidence/lab11-final-run1.txt) |
| AI-07 | Latest message lookup, PR #84 | TC-101. Check tied timestamps, empty chats and the local 200 ms target. | [Benchmark](../evidence/TC-101-performance.txt), [Run 1](../evidence/lab11-final-run1.txt) |
| AI-08 | Keyboard focus, PR #83 | TC-102. Confirm tab order, Escape, accessible names and return focus. | [Edge keyboard check](../evidence/TC-102-keyboard-retest.txt) |

Automated test design is checked by the [mutation exercise](mutation-check.md). Documentation changes are outside runtime feature coverage. The topic mappings above do not establish authorship of individual lines.
