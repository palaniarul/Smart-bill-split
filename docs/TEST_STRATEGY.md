# Testing Strategy — Smart Split Bills

**Status:** M0 Baseline

Our definition of done requires **verifiable evidence from executed tests** — not just visual inspection that screens render.

---

## 1. Test Frameworks by Stack Option

| Test Layer | Option A (Native Android — Current Repo) | Option B (Web / Capacitor) |
|---|---|---|
| Domain Unit & Financial Invariants | JUnit `4.13.2` (pure JVM, zero Android deps) | Vitest |
| DB / Repository Integration & Migrations | Robolectric `4.16.1` (`sdk = 36`) + in-memory/temp Room DB | Vitest + `fake-indexeddb` |
| UI / Critical User Journeys | Compose UI Test on Robolectric (no emulator/ADB available in cloud runtime) | Vitest + Testing Library / Playwright |
| Documentation & Schema Validation | `python3 scripts/validate-docs-and-schema.py` | Same script / Ajv |

> **Important Runtime Note:** In this cloud Android environment, there is **no Android emulator or ADB**. Never rely on `androidTest/` instrumented tests for milestone sign-off here; use Robolectric local JVM tests (`./gradlew :app:testDebugUnitTest`). Physical Android device verification happens during M7 release hardening.

---

## 2. Test Pyramid & Coverage Scope

### 2.1 Unit Tests (Fast, Deterministic)
- Minor-unit money parsing & formatting (INR paise + non-2-decimal currency check if added)
- Equal split algorithm (even & uneven remainders, deterministic `friendId` ordering)
- Custom split validator (exact match, ±1 minor unit rejection, zero/negative, duplicates)
- Net balance formula & trip zero-sum check
- Suggested settlement greedy solver (deterministic tie-breaks, already-settled trips)
- Date-only `YYYY-MM-DD` validation & local-date default (no UTC shift)
- UPI URI builder & escaping
- Backup JSON serializer / deserializer / semantic validator

### 2.2 Integration Tests (Real Storage Engine)
- Trip & friend CRUD + multi-trip isolation (no friend leakage across trips)
- Friend archival preserves historical expenses & balances
- Atomic expense creation (expense + participants committed together)
- Atomic expense edit (update amount, payer, participants, split method; rollback on injected failure)
- Soft delete excludes expense from balances/reports while preserving record
- Settlement recording updates balances once; duplicate detection works
- Database migrations from `v1 → vN` on populated fixtures without data loss
- Backup export → wipe → import round-trip preserves exact minor units, dates, and archive flags
- Invalid backup rejection leaves existing database completely unchanged

### 2.3 UI / Journey Tests
- Create trip → add friends → record equal & custom expenses → verify balances
- Select payer excluded from participants → verify balance signs and wording
- Edit historical expense (change amount & remove participant) → confirm explicit reallocation required before save
- Pick historical date (including before trip start date)
- Record settlement → verify balance update; open payment handoff → verify settlement NOT auto-created
- Export backup → preview invalid/valid backup → confirm replacement restore

---

## 3. Mandatory 20 Edge-Case Matrix

| # | Edge Case | Expected Result | Target Milestone |
|---|---|---|---|
| 1 | One participant | Single participant gets 100% of `totalAmountMinor` | M3 / M4 |
| 2 | Many participants (e.g., 17 friends, `10000` paise) | Sum == `10000`; first `r` sorted `friendId`s get `+1` paisa | M4 |
| 3 | Payer excluded from participants | Payer `+T`, participants sum to `-T`, net sum `0` | M3 / M4 |
| 4 | Payer included in participants | Payer `+(T - payerShare)`, net sum `0` | M3 / M4 |
| 5 | Uneven equal split (`10001` ÷ 3) | `[3334, 3334, 3333]` deterministically by `friendId` asc | M4 |
| 6 | Custom split with 1 paisa mismatch | Rejected with explicit `±₹0.01` delta; no silent adjustment | M3 / M4 |
| 7 | Zero amount (`0` paise) | Rejected for expenses and settlements | M3 / M4 |
| 8 | Negative amount (`-500` paise) | Rejected for expenses, custom shares, and settlements | M3 / M4 |
| 9 | Very large amount (e.g., `99999999999` paise) | No overflow, no floating-point precision loss | M4 |
| 10 | Expense edited after settlement activity | Balances recalculate cleanly; existing settlement untouched | M4 / M5 |
| 11 | Friend archived after historical expenses | Historical expenses & balances unchanged; friend badged Archived | M2 / M4 |
| 12 | Duplicate settlement attempt | UI warning + idempotency check prevents accidental double entry | M5 |
| 13 | Interrupted / failed database write | Transaction rolls back; no partial expense/participant rows | M3 / M6 |
| 14 | Invalid backup (bad schema, broken FK, wrong sum) | Rejected cleanly with reason; existing data untouched | M6 |
| 15 | Empty trip (0 friends, 0 expenses, 0 settlements) | Total spent `0`, empty-state UI, charts render safely | M2 / M5 |
| 16 | Expense dated before trip start date | Allowed and displayed accurately without timezone shift | M3 |
| 17 | Browser refresh during normal use (Web) | Data persists in IndexedDB with zero loss | M7 (Web) |
| 18 | Android application restart | Data persists in Room SQLite with zero loss | M1 / M7 |
| 19 | Offline operation | All CRUD, balance, report, and backup flows work offline | M7 |
| 20 | Export/import on a second device | Exact round-trip fidelity; zero rounding or date shift | M6 / M7 |

---

## 4. Reporting Standards (Zero Hidden Tests)

Every milestone report MUST list exact counts from executed test output:
- **Executed:** total run
- **Passed:** verified green
- **Failed:** any failures (must explain)
- **Skipped:** `@Ignore` / `.skip` / excluded tests (never hide)
- **Blocked:** tests that could not run in the environment (e.g., physical device tests in cloud runtime)
