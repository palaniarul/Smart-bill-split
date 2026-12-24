# Changelog — Smart Split Bills (Web-First)

All notable changes and milestone transitions are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [Unreleased]

### Added — M0 Web-First Baseline (`smart-split-bills-web/`) — 2026-12-24
- Established standalone Web-first M0 documentation baseline implementing owner-approved **Option B** (React + TypeScript + Vite + Tailwind CSS + PWA + Dexie/IndexedDB + Vitest + Vercel + future Capacitor Android).
- Copied verbatim platform-agnostic specs from the preserved Android template workspace:
  - `docs/PRODUCT_REQUIREMENTS.md`
  - `docs/BACKUP_RESTORE.md`
  - `docs/SECURITY_PRIVACY.md`
  - `docs/schemas/backup-format-v1.schema.json`
  - `docs/reports/REPORT_TEMPLATE.md`
  - `.githooks/post-commit`
  - `scripts/safe-commit-push.sh`
- Archived historical Android inspection report as `docs/reports/M0_ANDROID_TEMPLATE_BASELINE_REPORT.md`.
- Created Web-first adapted documentation:
  - `README.md`, `GEMINI_PROJECT_INSTRUCTIONS.md`, `.gitignore`
  - `docs/ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/FINANCIAL_RULES.md`
  - `docs/TEST_STRATEGY.md`, `docs/ROADMAP.md`, `docs/DECISIONS_AND_ASSUMPTIONS.md`
  - `docs/FOLDER_STRUCTURE.md`, `docs/RELEASE_CHECKLIST.md`, `docs/CHANGELOG.md`
  - `.github/workflows/ci.yml`, `scripts/validate-docs-and-schema.py`
  - `docs/reports/M0_DOCUMENTATION_BASELINE_REPORT.md`

### Decisions Recorded — 2026-12-24
- **`OD-001` Closed:** Option B (Web-first React/TS/Vite/Dexie/Capacitor) approved.
- **`OD-004` Closed:** Working policies `ASSUMP-001` through `ASSUMP-007` approved.
- **`OD-005` Retired:** Android template dependency question no longer applies to the Web-first repo.
- Preserved original Android-only template workspace untouched.
- Zero M1+ application files (`package.json`, `src/`, `android/`) created.
