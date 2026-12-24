# Changelog — Smart Split Bills

All notable changes and milestone transitions are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [Unreleased]

### Added — M0 (Documentation and Project Baseline) — 2026-12-24
- Root project guide (`README.md`) and agent workflow rules (`GEMINI_PROJECT_INSTRUCTIONS.md`).
- Full specification suite under `docs/`:
  - `PRODUCT_REQUIREMENTS.md`
  - `ARCHITECTURE.md`
  - `DATABASE_SCHEMA.md`
  - `FINANCIAL_RULES.md`
  - `BACKUP_RESTORE.md`
  - `SECURITY_PRIVACY.md`
  - `TEST_STRATEGY.md`
  - `ROADMAP.md`
  - `DECISIONS_AND_ASSUMPTIONS.md`
  - `FOLDER_STRUCTURE.md`
  - `RELEASE_CHECKLIST.md`
  - `CHANGELOG.md`
- Versioned backup JSON Schema (`docs/schemas/backup-format-v1.schema.json`, Draft 2020-12).
- Standardized 25-section milestone report template (`docs/reports/REPORT_TEMPLATE.md`).
- GitHub CI template (`.github/workflows/ci.yml`), safe post-commit hook template (`.githooks/post-commit`), safe commit/push helper (`scripts/safe-commit-push.sh`), and docs/schema validator (`scripts/validate-docs-and-schema.py`).
- M0 baseline inspection and handover report (`docs/reports/M0_DOCUMENTATION_BASELINE_REPORT.md`).

### Changed — M0 (Platform Metadata Sync Only) — 2026-12-24
- Initialized empty `metadata.json` `"name"` and `"description"` to `"Smart Split Bills"` (preserving `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`).
- Updated `app/src/main/res/values/strings.xml` `app_name` from template `"My Application"` to `"Smart Split Bills"`.

### Notes
- No M1+ application code, database entities, UI screens, or Gradle dependency changes were made during M0.
- Critical stack mismatch (`OD-001`) **RESOLVED**: Owner explicitly approved **Option B** (Web-first: React + TypeScript + Vite + Responsive Web + Vercel + Capacitor for future Android packaging + shared financial logic + offline-first local storage + versioned manual JSON backup/restore). The `/app/applet` Android-only workspace is preserved as a reference workspace and will not be deleted, overwritten, or destructively converted.
- `ASSUMP-001` through `ASSUMP-008` remain recommended assumptions (not promoted to confirmed requirements) pending explicit sign-off (`OD-004`).
- Git repository is not yet initialized in this workspace (`OD-002` remains OPEN).
