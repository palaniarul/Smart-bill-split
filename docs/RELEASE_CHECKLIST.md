# Release Checklist — Smart Split Bills

**Status:** M0 Baseline (All items unchecked until M7 release hardening)

---

## 1. Financial Integrity Gate
- [ ] Zero floating-point arithmetic in domain calculations and currency parsing
- [ ] All 9 mandatory financial invariants pass automated test suite
- [ ] Uneven equal split remainder policy verified and matches `ASSUMP-001` (or approved revision)
- [ ] Custom split ±1 minor-unit mismatch rejected without silent adjustment
- [ ] Payer-excluded and payer-included scenarios verified
- [ ] Atomic expense edit rollback verified under failure test
- [ ] All balance dashboard figures and report charts derive from ledger and reconcile to `0`

## 2. Historical Data & Friend Rules Gate
- [ ] Date-only values (`YYYY-MM-DD`) show no timezone day shift across UTC-12 to UTC+14
- [ ] Historical dates before trip start date work cleanly
- [ ] Archiving a friend preserves all historical expense participation and balances
- [ ] Permanent deletion blocked for friends with financial records
- [ ] Multiple trips verified to have zero cross-trip data leakage

## 3. Settlements & Payment Handoff Gate
- [ ] Opening a UPI intent does NOT auto-create or confirm a settlement
- [ ] Copy instructions and share reminder work offline/online cleanly
- [ ] Duplicate settlement warning & idempotency verified
- [ ] No banking credentials or UPI PINs requested or stored anywhere

## 4. Backup & Recovery Gate
- [ ] `ALL_DATA` export → wipe → import round-trip verified
- [ ] `SINGLE_TRIP` export/import verified (per `OD-003`)
- [ ] Invalid JSON, wrong `formatId`, unsupported `schemaVersion`, broken FKs, and mismatched totals all rejected cleanly with zero data corruption
- [ ] Import preview shows accurate counts and explicit replacement warning
- [ ] Cross-device export/import verified on a second device (Android ↔ Android / Android ↔ Web)

## 5. Platform, UX & Accessibility Gate
- [ ] Responsive layout verified on compact phone, foldable/tablet (and desktop browser for Web)
- [ ] All interactive controls meet minimum `48dp` touch target (Android)
- [ ] Clear text sign labels (`To receive` / `Owes` / `Settled`) — not color-only
- [ ] Meaningful `contentDescription` / ARIA labels on icons and charts
- [ ] Offline mode verified for all core workflows
- [ ] App restart persistence verified on Android (and browser refresh on Web)
- [ ] Empty states handled cleanly on trips, friends, expenses, settlements, reports, and charts

## 6. Security, Build & Distribution Gate
- [ ] No `.env`, secrets, keystores, local DBs, or private backups tracked in Git
- [ ] No unnecessary dangerous permissions in `AndroidManifest.xml`
- [ ] Android `allowBackup` / `backup_rules.xml` / `data_extraction_rules.xml` intentionally configured
- [ ] Custom adaptive launcher icon and final `applicationId` verified
- [ ] No `fallbackToDestructiveMigration()` in production builds
- [ ] Debug/release builds pass cleanly; automated CI green on main branch
- [ ] Real-trip acceptance test completed and signed off by Product Owner
- [ ] `docs/reports/M7_RELEASE_HARDENING_REPORT.md` published and reviewed
