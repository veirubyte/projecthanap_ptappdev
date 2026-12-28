# Week 13 Accessibility Audit Report — Project HANAP

- **Audit date:** `2026-12-28`
- **Automated engine:** `axe-core` **`4.14.1`** against live rendered HTML via headless browser at `http://127.0.0.1:3026`
- **BEFORE commit:** `00a96be` (*Merge pull request #86 — pre-remediation baseline*) — raw JSON: [a11y/axe-before.json](a11y/axe-before.json)
- **AFTER commit:** `9f8bb1c` (merged via **PR `#87`**, merge commit **`b1ae0b2`**) — raw JSON: [a11y/axe-after.json](a11y/axe-after.json)
- **Routes audited:** 9 live routes (`HTTP 200` on every route, public + student + admin, including `/items/new`)
- **Automated test verification on `9f8bb1c` / PR `#87` (`b1ae0b2`):** `66/66` passed ×2 consecutive runs (`7.29s`, `7.37s`, exit `0`) — see [test-run.txt](test-run.txt) and [vitest-output.log](vitest-output.log)

> **Executive Summary:** Automated `axe-core` violations dropped from **8 unique rules / 25 page×rule entries / 44 DOM nodes (10 Critical · 29 Serious · 5 Moderate · 0 Minor)** to **0 rules / 0 entries / 0 DOM nodes** across all 9 audited routes. Focus-outline visibility improved from **2/4 PASS** to **4/4 PASS**.

---

## 1. Before vs. After Totals (`axe-core` `4.14.1`)

| Metric | BEFORE (`00a96be`) | AFTER (`9f8bb1c` / PR `#87` `b1ae0b2`) | Delta |
| --- | :---: | :---: | :---: |
| Timestamp (UTC) | `2026-12-28T10:39:10.715Z` | `2026-12-28T10:49:31.932Z` | — |
| Pages audited (`HTTP 200`) | 9 | 9 | 0 |
| Unique rules violated | **8** | **0** | **-8** |
| Page × Rule violation entries | **25** | **0** | **-25** |
| Total violating DOM nodes | **44** | **0** | **-44** |
| Nodes — **Critical** | 10 | 0 | -10 |
| Nodes — **Serious** | 29 | 0 | -29 |
| Nodes — **Moderate** | 5 | 0 | -5 |
| Nodes — **Minor** | 0 | 0 | 0 |
| Unique rules by severity | 3C · 2S · 3M · 0m | 0C · 0S · 0M · 0m | All resolved |

## 2. Results by Live Route (All 9 Routes — `HTTP 200`)

| Route | Role | HTTP | BEFORE Rules | BEFORE Nodes (C / S / M / m) | AFTER Rules | AFTER Nodes (C / S / M / m) |
| --- | --- | :---: | :---: | :---: | :---: | :---: |
| `/` | public | 200 | 1 | 1 (0 / 1 / 0 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| `/login` | public | 200 | 1 | 1 (0 / 1 / 0 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| `/register` | public | 200 | 1 | 3 (0 / 3 / 0 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| `/forgot-password` | public | 200 | 2 | 3 (1 / 2 / 0 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| `/dashboard` | student | 200 | 4 | 12 (2 / 9 / 1 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| `/items/new` | student | 200 | 3 | 4 (1 / 3 / 0 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| `/claims/101` | student | 200 | 3 | 4 (0 / 3 / 1 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| `/settings` | student | 200 | 4 | 6 (0 / 4 / 2 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| `/admin/dashboard` | admin | 200 | 6 | 10 (6 / 3 / 1 / 0) | **0** | **0** (0 / 0 / 0 / 0) |
| **Total** | — | — | **25 entries (8 unique)** | **44 (10 / 29 / 5 / 0)** | **0** | **0 (0 / 0 / 0 / 0)** |

## 3. Finding-to-Fix Mapping (All 8 `axe-core` Rules + Focus Controls → PR `#87` `b1ae0b2`)

| Rule / Check | Impact | BEFORE Nodes | Affected Routes | Exact Fix Applied (PR `#87` `b1ae0b2`) | Commit | AFTER |
| --- | :---: | :---: | --- | --- | :---: | :---: |
| `aria-allowed-attr` | **Critical** | 4 | `/admin/dashboard` (4) | Added `role="tab"` to `#tab-btn-posted`, `#tab-btn-guest`, `#tab-btn-disputes`, and `#tab-btn-surrendered` so `aria-selected` is valid (`views/pages/adminDashboard.ejs`). | `9162904` | **0** |
| `aria-required-children` | **Critical** | 3 | `/forgot-password` (1), `/items/new` (1), `/admin/dashboard` (1) | Added `role="tab"` (and `aria-selected` sync + `aria-label` on `role="tablist"`) inside recovery tabs (`views/pages/forgotPassword.ejs`), `#reportModeToggle` (`views/pages/reportItem.ejs`), and security dashboard tabs (`views/pages/adminDashboard.ejs`). | `9162904` | **0** |
| `select-name` | **Critical** | 3 | `/dashboard` (2), `/admin/dashboard` (1) | Added `<label class="sr-only">` for `#dashboardFeedTypeFilter` and `#dashboardFeedCategoryFilter` (plus `#dashboardFeedSearch`) in `views/pages/dashboard.ejs`, and for Log Found Item `item_name`, `category`, `location_found_lost`, and `description` in `views/pages/adminDashboard.ejs`. | `9162904` | **0** |
| `color-contrast` | **Serious** | 18 | `/login` (1), `/register` (3), `/forgot-password` (2), `/dashboard` (7), `/items/new` (1), `/claims/101` (1), `/settings` (2), `/admin/dashboard` (1) | Darkened low-contrast `text-slate-400`/`text-slate-500` copy and inactive tab labels to `text-slate-600`/`text-slate-700` (with dark-mode `dark:text-slate-300`), and removed `opacity-55`/`opacity-65` dimming on dashboard progress labels (`views/pages/login.ejs`, `register.ejs`, `forgotPassword.ejs`, `dashboard.ejs`, `reportItem.ejs`, `chat.ejs`, `settings.ejs`, `adminDashboard.ejs`, `views/partials/navbar.ejs`). | `9162904` | **0** |
| `label-content-name-mismatch` | **Serious** | 11 | `/` (1), `/dashboard` (2), `/items/new` (2), `/claims/101` (2), `/settings` (2), `/admin/dashboard` (2) | Removed overriding `aria-label` from `#userMenuBtn` (added `<span class="sr-only">Account options:</span>` + `aria-hidden="true"` on avatar/chevron) in `views/partials/navbar.ejs` (`9162904`), then removed overriding `aria-label`s from `#lens-trigger` (`views/pages/landing.ejs`, using `<span class="sr-only">Enter Project HANAP Portal</span>`) and `#notificationBellLink` (`views/partials/navbar.ejs`, using `<span class="sr-only">Notifications</span>` + `#notificationUnreadLabel` `sr-only` span in HTML & JS) (`9f8bb1c`). | `9162904`, `9f8bb1c` | **0** |
| `heading-order` | **Moderate** | 2 | `/dashboard` (1), `/settings` (1) | Fixed skipped heading levels from `<h4>` to `<h3>` on dashboard cards/tips (`views/pages/dashboard.ejs`) and Settings Danger Zone (`views/pages/settings.ejs`). | `9162904` | **0** |
| `page-has-heading-one` | **Moderate** | 2 | `/claims/101` (1), `/admin/dashboard` (1) | Promoted claim chat item title `<span>` to `<h1>` (`views/pages/chat.ejs`) and added `<h1 class="sr-only">Security Admin Dashboard</h1>` (`views/pages/adminDashboard.ejs`). | `9162904` | **0** |
| `landmark-unique` | **Moderate** | 1 | `/settings` (1) | Added `aria-label="Primary navigation"` on the main navbar `<nav>` (`views/partials/navbar.ejs`) and `aria-label="Settings sections"` on `#settingsTabNav` (`views/pages/settings.ejs`). | `9162904` | **0** |
| **Focus outline visibility** *(manual check)* | Manual | 2/4 FAIL | `/` (`#lens-trigger`), `/register` (`button[data-password-field="password"]`) | Replaced bare `focus:outline-none` with explicit `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600` on `#lens-trigger` (`landing.ejs`), password toggles (`register.ejs`, `forgotPassword.ejs`), and dashboard feed filter controls (`dashboard.ejs`). | `9162904` | **4/4 PASS** |

---

## 4. Four Manual Accessibility Tests (Before & After Screenshots)

### Test 1 — Keyboard Tab Navigation

| Route | BEFORE (`00a96be`) | AFTER (`9f8bb1c` / PR `#87` `b1ae0b2`) |
| --- | --- | --- |
| `/login` | `skip link = false`, `invisible stops = 0`, `missing-ring stops = 0` | `skip link = false`, `invisible stops = 0`, `missing-ring stops = 0` |
| `/dashboard` | `skip link = false`, `invisible stops = 0`, `missing-ring stops = 0` | `skip link = false`, `invisible stops = 0`, `missing-ring stops = 0` |

- **BEFORE screenshot:** [before-01-keyboard.png](../testing-Lab1point2/screenshots/a11y/before-01-keyboard.png)
- **AFTER screenshot:** [after-01-keyboard.png](../testing-Lab1point2/screenshots/a11y/after-01-keyboard.png)
- **Note:** Automated headless keyboard-stop inspection only — no spoken screen-reader session (NVDA/JAWS/VoiceOver) is claimed here. Adding a `"Skip to main content"` link remains an optional future usability improvement. Earlier Escape/focus-return evidence for `#userMenuDropdown` and `#reportMatchOverlay` is preserved in `docs/evidence/TC-102-keyboard-retest.txt`.

### Test 2 — Focus Outline Visibility (`2/4 PASS` → **`4/4 PASS`**)

| Control | Selector | BEFORE (`00a96be`) — `outline` / `boxShadow` | BEFORE | AFTER (`9f8bb1c`) — `outline` / `boxShadow` | AFTER |
| --- | --- | --- | :---: | --- | :---: |
| Landing `#lens-trigger` | `#lens-trigger` | `solid 2px` / `rgba(0, 0, 0, 0) 0px 0px 0px 0px` | **FAIL** | `solid 2px` / `rgb(255, 255, 255) 0px 0px 0px 0px, rgb(37, 99, 23…)` | **PASS** |
| Register password toggle | `button[data-password-field="password"]` | `solid 2px` / `none` | **FAIL** | `solid 2px` / `rgb(255, 255, 255) 0px 0px 0px 0px, rgb(37, 99, 23…)` | **PASS** |
| Dashboard `#dashboardFeedTypeFilter` | `#dashboardFeedTypeFilter` | `solid 2px` / `rgb(255, 255, 255) 0px 0px 0px 0px, rgb(37, 99, 23…)` | **PASS** | `solid 2px` / `rgb(255, 255, 255) 0px 0px 0px 0px, rgb(37, 99, 23…)` | **PASS** |
| Control: Login `#email` | `input[name="email"]` | `solid 2px` / `rgb(255, 255, 255) 0px 0px 0px 0px, rgba(59, 130, …)` | **PASS** | `solid 2px` / `rgb(255, 255, 255) 0px 0px 0px 0px, rgba(59, 130, …)` | **PASS** |

- **BEFORE screenshot:** [before-02-focus-outline.png](../testing-Lab1point2/screenshots/a11y/before-02-focus-outline.png)
- **AFTER screenshot:** [after-02-focus-outline.png](../testing-Lab1point2/screenshots/a11y/after-02-focus-outline.png)

### Test 3 — 200% Zoom Reflow (`640px` Effective Width — **`0px` Overflow PASS**)

| Route | `innerWidth` | `scrollWidth` | Horizontal Overflow | `overflowPx` | Top Clipped Element Beyond `vw` |
| --- | :---: | :---: | :---: | :---: | --- |
| `/dashboard` | `640px` | `640px` | `false` | **`0px`** | `<div>` right=`770px` (`+130px`, `clippedByAncestor=true`) |
| `/login` | `640px` | `640px` | `false` | **`0px`** | `<div>` right=`736px` (`+96px`, `clippedByAncestor=true`) |
| `/admin/dashboard` | `640px` | `640px` | `false` | **`0px`** | `<div>` right=`752px` (`+112px`, `clippedByAncestor=true`) |

*(Identical `0px` horizontal overflow in both BEFORE `00a96be` and AFTER `9f8bb1c`.)*

- **BEFORE screenshot:** [before-03-zoom200.png](../testing-Lab1point2/screenshots/a11y/before-03-zoom200.png)
- **AFTER screenshot:** [after-03-zoom200.png](../testing-Lab1point2/screenshots/a11y/after-03-zoom200.png)

### Test 4 — Greyscale / Achromatopsia (Non-Color Status Clarity — **PASS**)

- Visible text-bearing status badges/pills detected on `/dashboard`: **`30`** (both BEFORE and AFTER)
- Sample badge labels legible without color: **`Lost`**, **`Found`**, **`Resolved`**, **`Active`**
- Zero color-only status indicators found; every badge pairs visual tone with explicit text labels.

- **BEFORE screenshot:** [before-04-greyscale.png](../testing-Lab1point2/screenshots/a11y/before-04-greyscale.png)
- **AFTER screenshot:** [after-04-greyscale.png](../testing-Lab1point2/screenshots/a11y/after-04-greyscale.png)

---

## 5. Raw Artifacts & Links

- Raw `axe-core` `4.14.1` JSON (BEFORE `00a96be`): [a11y/axe-before.json](a11y/axe-before.json)
- Raw `axe-core` `4.14.1` JSON (AFTER `9f8bb1c` / PR `#87` `b1ae0b2`): [a11y/axe-after.json](a11y/axe-after.json)
- Screenshots directory: `docs/testing-Lab1point2/screenshots/a11y/` (`before-01..04-*.png`, `after-01..04-*.png`)
- Post-fix automated test suite runs (`66/66` ×2): [test-run.txt](test-run.txt) · [vitest-output.log](vitest-output.log)
- Related inclusive language & label review: [inclusive-interface-review.md](inclusive-interface-review.md)
