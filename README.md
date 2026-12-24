# Smart Split Bills

**One manager. Multiple friends. One trustworthy trip ledger.**

Smart Split Bills is a trip-based, offline-first shared-expense management application where one trip manager maintains friends, expenses, settlements, reports, and manual backups for a group. Friends do not need accounts or logins for the MVP.

> **Current Status:** `M0 — Documentation and Project Baseline` (No application features implemented yet.)

---

## Critical Baseline Discovery (Action Required Before M1)

This workspace is currently a **native Android project (Kotlin 2.4.21, Jetpack Compose, Material 3, Gradle 9.3.1 KTS, Room 2.7.0)** — **not** the React / TypeScript / Vite / Capacitor / Dexie web repository proposed in the initial master handoff blueprint.

| Aspect | Blueprint Proposal | Actual Workspace Repository |
|---|---|---|
| UI Framework | React + TypeScript + Tailwind CSS | Native Android Kotlin + Jetpack Compose (M3) |
| Build Tool / Package Manager | Vite + npm (Node.js) | Gradle 9.3.1 (Kotlin DSL) + Version Catalog |
| Local Database | IndexedDB (Dexie) | Room 2.7.0 (SQLite) pre-configured |
| Android Delivery | Capacitor wrapper | Native Android (`compileSdk = 37`, `minSdk = 24`) |
| Web Delivery | Responsive Web / PWA (Vercel) | Not present in this workspace |
| Version Control | Git + GitHub remote | Not initialized (`.git` absent) |

**No stack conversion or M1 implementation has been performed.** See [docs/DECISIONS_AND_ASSUMPTIONS.md](docs/DECISIONS_AND_ASSUMPTIONS.md) (`OD-001`) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for options and trade-offs requiring owner approval before starting M1.

---

## Core Product Principles

1. **Integer minor-unit arithmetic only** — Never use floating-point math for money (`₹125.50` = `12550` paise).
2. **Independent payer and participants** — Payer does not need to be a participant in the expense.
3. **Historical integrity** — Date-only values stored as `YYYY-MM-DD`; friends with financial history are archived, never permanently deleted.
4. **Ledger-derived balances & reports** — Balances and charts are always computed from underlying expenses and settlements.
5. **Explicit settlements** — Opening a UPI intent never automatically marks a payment as completed.
6. **Offline-first & manual backup bridge** — Versioned JSON backup (`backup-format-v1`) with strict validation and preview before atomic restore.
7. **Evidence-based milestones** — Every milestone ends with verified test output, review notes, and a Markdown report under `docs/reports/`.

---

## Documentation Index

| Document | Purpose |
|---|---|
| [GEMINI_PROJECT_INSTRUCTIONS.md](GEMINI_PROJECT_INSTRUCTIONS.md) | Working rules, milestone workflow, and guardrails for Gemini |
| [docs/PRODUCT_REQUIREMENTS.md](docs/PRODUCT_REQUIREMENTS.md) | Confirmed decisions, MVP scope, and non-goals |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layered architecture, stack reconciliation, and platform isolation |
| [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | Logical & Room/IndexedDB relational model, keys, indexes, and migrations |
| [docs/FINANCIAL_RULES.md](docs/FINANCIAL_RULES.md) | Minor-unit rules, split policies, balance formula, and 9 invariants |
| [docs/BACKUP_RESTORE.md](docs/BACKUP_RESTORE.md) | Export/import lifecycle, validation safeguards, and restore semantics |
| [docs/SECURITY_PRIVACY.md](docs/SECURITY_PRIVACY.md) | Local-only privacy, UPI safety, and future cloud security checklist |
| [docs/TEST_STRATEGY.md](docs/TEST_STRATEGY.md) | Unit, integration, UI, and 20 required edge-case test scenarios |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones M0–M8 with scopes and acceptance criteria |
| [docs/DECISIONS_AND_ASSUMPTIONS.md](docs/DECISIONS_AND_ASSUMPTIONS.md) | Confirmed decisions, explicit assumptions, and open owner decisions |
| [docs/FOLDER_STRUCTURE.md](docs/FOLDER_STRUCTURE.md) | Current Android repo layout and target modular structure |
| [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) | Pre-release verification gates for Android and Web |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Version and milestone change history |
| [docs/schemas/backup-format-v1.schema.json](docs/schemas/backup-format-v1.schema.json) | JSON Schema (Draft 2020-12) for v1 manual backup files |
| [docs/reports/REPORT_TEMPLATE.md](docs/reports/REPORT_TEMPLATE.md) | Standardized 25-section milestone report template |
| [docs/reports/M0_DOCUMENTATION_BASELINE_REPORT.md](docs/reports/M0_DOCUMENTATION_BASELINE_REPORT.md) | Complete M0 inspection, validation, and handover report |

---

## Local Verification Commands (Current Android Workspace)

```bash
# Run local JVM unit tests (including Robolectric)
./gradlew :app:testDebugUnitTest

# Validate documentation links and backup JSON Schema (stdlib python3)
python3 scripts/validate-docs-and-schema.py
```

---

## GitHub & CI Setup

Because this workspace is not yet initialized as a Git repository, `.github/workflows/ci.yml`, `.githooks/post-commit`, and `scripts/safe-commit-push.sh` are documented and staged as non-destructive templates. Connect GitHub via the AI Studio GitHub panel or initialize your repository manually before enabling hooks. Never force-push or commit `.env`, `debug.keystore`, local database files, or private backups.
