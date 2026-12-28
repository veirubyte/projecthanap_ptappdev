# Project HANAP System Architecture

- **Repository:** `https://github.com/veirubyte/projecthanap_ptappdev`
- **Production URL:** `https://projecthanap-campus-system.vercel.app`
- **Baseline Commit:** `ca9c90a` (PR #90, `main`)

Project HANAP (*Holistic Asset Notification & Access Portal*) is a server-rendered Express 5 web application using the Model-View-Controller (MVC) pattern with a dedicated service layer and dual-database adapter (local MySQL/MariaDB via `mysql2` and hosted Supabase PostgreSQL via `pg`).

## High-Level Request Flow

```mermaid
flowchart LR
    Browser["Browser (EJS HTML + JS + CSS)"]
    Entry["Express Entry (api/index.js / server.js -> app.js)"]
    Routes["routes/ (URL dispatch)"]
    Middleware["middleware/ (auth, upload, security, viewLocals)"]
    Controllers["controllers/ (request handling)"]
    Services["services/ + lib/ (business logic & validation)"]
    Models["models/ (parameterized SQL queries)"]
    DB["MySQL / MariaDB or Supabase PostgreSQL"]
    Views["views/ (EJS templates)"]
    Public["public/ (CSS, JS, icons, uploads)"]

    Browser -->|HTTP/HTTPS Request| Entry
    Entry --> Routes
    Routes --> Middleware
    Middleware --> Controllers
    Controllers --> Services
    Controllers --> Models
    Services --> Models
    Models --> DB
    DB --> Models
    Models --> Controllers
    Controllers -->|Render HTML| Views
    Views -->|HTML Response| Browser
    Browser -->|Static Assets| Public
```

### Runtime Entry Points

- **`server.js`**: Local and standard Node.js host entry point (`npm start`). Loads `app.js`, validates `PORT`, starts listening on `process.env.PORT || 3000`, and schedules the 24-hour `flagStaleItems()` lifecycle interval from `services/lifecycle.js`.
- **`api/index.js`**: Vercel serverless function entry point configured in `vercel.json`. Exports the Express app from `app.js` without calling `listen()`.
- **`app.js`**: Core Express application configuration. Loads environment variables via `dotenv`, applies `helmet`, `compression`, body parsers, database-backed sessions (`config/sessionStore.js`), CSRF protection (`config/security.js`), mounts routers, serves `/uploads/:filename` (with database Base64 fallback for serverless environments), exposes `GET /health`, and defines 404/error handlers.

## Repository Folder Guide

### `api/`
Contains the Vercel serverless adapter (`index.js`) that wraps and exports the configured Express app from `app.js`. No business logic or route definitions belong in this folder; it exists solely to bridge the hosting platform's serverless runtime with the shared Express application.

### `config/`
Holds infrastructure and cross-cutting configuration modules: the dual-database connection pool adapter (`db.js` supporting MySQL/MariaDB and Supabase PostgreSQL), institutional role and domain rules (`roles.js`), rate limiters and CSRF protection helpers (`security.js`), and the persistent database-backed session store (`sessionStore.js`). Environment-specific secrets are never hardcoded here; all values come from `process.env`.

### `controllers/`
Contains HTTP request handlers that coordinate middleware output, input validation, services, models, and EJS view rendering or redirects (`homeController.js`, `authController.js`, `itemController.js`, `assistantController.js`). Controllers validate requests, enforce ownership/state checks, and return appropriate HTTP status codes (`200`, `302`, `303`, `401`, `403`, `404`, `405`, `422`). Raw SQL queries belong in `models/`, not controllers.

### `db/`
Stores the canonical MySQL/MariaDB relational schema dump (`db/schema.sql`) used by local workstations and automated test database resets. The PostgreSQL counterpart for production deployments sits at the repository root (`supabase_schema.sql`). Schema documentation in [`schema.md`](schema.md) mirrors `db/schema.sql` directly.

### `docs/`
Houses project specifications, user manuals, design standards, testing evidence, and Lab 1.3 deployment/turnover records. Subfolders organize Lab 1.1 manual test evidence (`docs/evidence/`), automated testing and audit reports (`docs/testing/`), Lab 1.2/Week 13 screenshots (`docs/testing-Lab1point2/`), and production deployment documentation (`docs/deployment/`). See [`README.md`](README.md) for the deliverables index.

### `lib/`
Provides pure, framework-free helper utilities shared between controllers and automated unit tests. Currently contains `validation.js`, which defines allowed item categories and implements `validateItemReport()` and `validateClaim()` with consistent trimming, type checks, and boundary limits (such as 1 to 500 characters for claim proof).

### `middleware/`
Contains Express middleware executed along the route pipeline: role-based access guards (`auth.js`: `requireAuth`, `requireAdmin`, `requireNonAdminAuth`), Multer upload handling and pre-CSRF multipart parsing (`reportUpload.js`), security middleware exports (`security.js`), and shared template locals (`viewLocals.js`) that inject session user details, role flags, and notification counts into every rendered EJS view.

### `migrations/`
Contains incremental SQL and idempotent Node.js migration scripts for upgrading existing databases without losing data: `add_custody_receipt_columns.sql` (adds physical custody tracking columns and FK to `item_reports`), `autoMigrate.js` (runtime schema guard), and `hashOwnershipAnswers.js` (converts legacy plaintext verification answers to hashed `hanap-scrypt-v1` values).

### `models/`
Encapsulates all parameterized SQL persistence logic against the database pool (`connectionModel.js`, `userModel.js`, `itemReportModel.js`, `claimModel.js`, `mfaModel.js`, `auditLogModel.js`). Isolating SQL inside models prevents query duplication across controllers and supports atomic transaction helpers for critical state changes such as custody handover release and rejection.

### `public/`
Stores static client-side assets served directly by Express and Vercel: custom stylesheets (`css/style.css`, `css/assistant.css`), client scripts (`js/main.js`, `js/assistant.js`, `js/photoUploadHelper.js`, self-hosted `js/lucide.min.js`), branding icons and images (`images/`, favicons, app icons), and the local development upload directory (`uploads/`). Production serverless deployments serve uploaded item photos from database Base64 fallback (`item_report_images.file_data`) via `/uploads/:filename`.

### `routes/`
Maps URL paths and HTTP methods to middleware chains and controller handlers (`homeRoutes.js`, `authRoutes.js`, `itemRoutes.js`, `assistantRoutes.js`). Route files keep authorization, rate-limiting, CSRF, and upload middleware attached explicitly next to each endpoint definition.

### `services/`
Implements cohesive domain services separate from HTTP concerns: ownership answer normalization, hashing, and similarity scoring (`answerMatch.js`), email delivery via Nodemailer SMTP (`email.js`), 6-digit MFA code generation and verification (`mfa.js`), signed trusted-device cookies (`deviceTrust.js`), the 60-day stale report archiver (`lifecycle.js`), and the HANAP AI Assistant stack (`assistantPrompt.js`, `geminiAssistant.js`, `groqAssistant.js`, `hanapFallback.js`).

### `tests/`
Contains automated Vitest suites (`validation.test.js`, `routes.test.js`, `photoUpload.test.js`), isolated test database setup and reset scripts (`setup/reset-test-db.js`, `setup/run-test-db.js`), real session/CSRF test helpers (`helpers/session.js`), and earlier integration/UI audit scripts. Running `npm test` executes the 66-test Vitest regression suite against an isolated `campus_system_test` database.

### `views/`
Contains all server-rendered EJS templates. Full-page views live under `views/pages/` (public pages, authentication flows, catalog/dashboard, reporting, claims chat, settings, custody handover, and admin consoles), while reusable UI fragments live under `views/partials/` (navigation bar, theme setup script, flash messages, catalog/feed cards, and the floating HANAP AI Assistant widget).
