# Development Roadmap — Smart Split Bills

**Status:** M0 Baseline  
Every milestone requires explicit review and a new report under `docs/reports/` before starting the next milestone.

---

## M0 — Documentation and Project Baseline *(Current Milestone)*
- **Objective:** Establish the complete product, financial, data, security, testing, backup, and workflow blueprint grounded in the actual repository state.
- **Deliverables:** All `docs/*.md` specifications, `README.md`, `GEMINI_PROJECT_INSTRUCTIONS.md`, `docs/schemas/backup-format-v1.schema.json`, `docs/reports/REPORT_TEMPLATE.md`, `.github/workflows/ci.yml`, `.githooks/post-commit`, `scripts/safe-commit-push.sh`, `scripts/validate-docs-and-schema.py`, and `docs/reports/M0_DOCUMENTATION_BASELINE_REPORT.md`.
- **Acceptance Criteria:**
  - All baseline documents exist and are internally consistent.
  - Confirmed owner decisions are separated from assumptions and open decisions.
  - Financial invariants and deterministic rules are documented.
  - Repository state and stack conflict (`OD-001`) are honestly reported.
  - No M1+ application features are implemented.
  - Schema/docs validation script passes and baseline tests are executed and recorded.
- **Status:** Complete (awaiting owner & ChatGPT independent review + `OD-001` decision).

---

## M1 — Application Foundation
- **Objective:** Establish the runnable app shell, database foundation, repository abstractions, design system, and automated CI.
- **Gate:** Requires owner decision on `OD-001` (Option A: Native Android Kotlin/Compose/Room vs. Option B: React/TS/Vite/Capacitor/Dexie).
- **Scope:**
  - App identity/package setup (Option A: unique `applicationId`, custom adaptive launcher icon, `rootProject.name`, theme tokens; Option B: React/TS/Vite/Tailwind/PWA/Capacitor setup).
  - Clean layered module/package layout (`presentation`, `application`, `domain`, `data`).
  - Local database foundation (v1 schema, foreign keys, non-destructive migration scaffold, schema export).
  - Repository interfaces and base error handling.
  - CI pipeline enabled on GitHub.
- **Acceptance Criteria:**
  - App builds and launches cleanly.
  - Database opens, initializes default categories, and supports basic read/write queries.
  - Migration scaffold tested.
  - Baseline unit/Robolectric tests and production/debug build pass.
  - No M2+ trip/expense features added prematurely.

---

## M2 — Trip and Friend Management
- **Objective:** Manage multiple independent trips and trip-scoped friends.
- **Scope:** Create/edit/list/open/archive trips; add/edit/list/archive friends; optional payment handle field; empty-trip state; trip-scoped isolation guards.
- **Acceptance Criteria:**
  - Multiple trips operate independently with zero friend leakage across trips.
  - Archiving a friend never alters historical records.
  - Database CRUD and isolation tests pass.

---

## M3 — Expense Management
- **Objective:** Fast, trustworthy expense recording and editing.
- **Scope:** Add/edit/soft-delete (with confirmation) expenses; independent payer & participant selection; `EQUAL` and `CUSTOM` split inputs; local historical date picker (`YYYY-MM-DD`, allowing dates before trip start); expense list and detail views.
- **Acceptance Criteria:**
  - Payer can be excluded from or included in participants.
  - Invalid custom splits (even ±1 minor unit) are rejected clearly.
  - Editing expense + participants is strictly atomic.
  - Historical dates work without UTC day shift.
  - Automated unit and DB integration tests pass.

---

## M4 — Financial Engine and Balances *(Special Scrutiny)*
- **Objective:** Harden integer minor-unit accounting and deliver the balance dashboard.
- **Scope:** Complete pure-domain financial engine (money parser/formatter, deterministic equal split, custom validator, net balance computation, trip totals); balance dashboard showing paid, share, settlements sent/received, net balance, owed, and to receive with clear sign legend; randomized property-style invariant tests.
- **Acceptance Criteria:**
  - All 9 financial invariants pass automated tests including edge cases (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11).
  - Zero floating-point monetary arithmetic anywhere in domain logic.
  - Remainder distribution is deterministic.
  - UI balances reconcile 100% with the domain engine.

---

## M5 — Settlements, Payment Handoff, and Reports
- **Objective:** Close the financial loop with explicit settlements, UPI handoff, reminders, and ledger-derived charts.
- **Scope:** Record/list/soft-delete settlements; duplicate-entry warning + idempotency; suggested minimum-transfer settlement directions; UPI intent handoff + copy/share payment reminder (never auto-confirming); reports & charts (total spent, by category, by friend, contribution summary, settlement summary, outstanding balances).
- **Acceptance Criteria:**
  - Settlements affect balances exactly once.
  - Payment handoff never writes or confirms a settlement automatically.
  - Every report total and chart reconciles exactly with the underlying ledger.
  - Charts handle empty trips and large datasets cleanly.

---

## M6 — Backup and Recovery
- **Objective:** Protect local user data and enable cross-device transfer.
- **Scope:** `backup-format-v1` JSON export (`ALL_DATA` and `SINGLE_TRIP`); full 5-step import pipeline (parse/schema → semantic/FK/totals → preview → explicit confirm → atomic transactional restore); clear error reporting for invalid/unsupported files.
- **Acceptance Criteria:**
  - Export → wipe → import round-trip succeeds with exact fidelity.
  - Invalid or future-version backups are rejected without mutating existing data.
  - Restore is atomic (rolls back cleanly on failure).

---

## M7 — Release Hardening
- **Objective:** Prepare MVP for real trips.
- **Scope:** Responsive/adaptive UI review, accessibility audit (`48dp` targets, labels, non-color sign indicators), offline & restart persistence testing, performance profiling, Android auto-backup rule verification, real-trip acceptance testing, release checklist sign-off, distribution prep (APK/AAB and/or Vercel Web).
- **Acceptance Criteria:**
  - All critical workflows verified on target platforms.
  - Backup/restore verified across two devices.
  - Zero critical financial or data-loss defects.
  - `docs/RELEASE_CHECKLIST.md` signed off.

---

## M8 — Future Enhancements *(Not MVP — Owner Approval Required)*
Cloud backup, cross-device sync, manager authentication, multi-manager trips, friend accounts/views, push notifications, live payment provider confirmation, percentage/weighted/preset splits, multi-currency FX, receipt photo attachments, recurring expenses, automatic backup merging.
