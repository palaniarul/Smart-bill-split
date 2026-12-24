# Decisions and Assumptions Register — Smart Split Bills

**Status:** M0 Baseline  
Strictly separates **Confirmed Owner Decisions**, **Explicit Working Assumptions**, and **Open Decisions Requiring Owner Approval**.

---

## 1. Confirmed Owner Decisions

| ID | Area | Decision | Source |
|---|---|---|---|
| CD-01 | Platform | Both Android and Web | Blueprint §3 |
| CD-02 | Initial data protection | Local database and manual backup | Blueprint §3 |
| CD-03 | Future data protection | Automatic backup / cloud later | Blueprint §3 |
| CD-04 | User model | One trip manager; friends do not require accounts | Blueprint §3 |
| CD-05 | Trip model | Multiple independent trips | Blueprint §3 |
| CD-06 | Expenses | Payer and participants independently selectable | Blueprint §3 |
| CD-07 | Expense editing | Amount, payer, date, and participants editable | Blueprint §3 |
| CD-08 | Expense dates | Historical dates supported; default today's local date | Blueprint §3 |
| CD-09 | Settlements | Track explicit payments between friends | Blueprint §3 |
| CD-10 | Payment assistance | UPI / mobile-money payment handoff where available | Blueprint §3 |
| CD-11 | Reports | Balances, settlement summaries, expense charts | Blueprint §3 |
| CD-12 | Approach | Incremental milestone-based delivery | Blueprint §3 |
| CD-13 | Documentation | Markdown report for every milestone | Blueprint §3 |
| CD-14 | Source control | GitHub; attempt safe automatic push after authorized commits | Blueprint §3 |

---

## 2. Working Assumptions (Proposed — Pending Confirmation or Adjustment)

| ID | Assumption | Rationale | Impact if Changed |
|---|---|---|---|
| ASSUMP-001 | Equal split remainder `+1` minor unit is assigned to the first `r` participants sorted by **`friendId` ascending** (lexicographic UTF-16/ASCII order). | Completely deterministic, immune to UI tap order or friend renames, identical on Kotlin and TypeScript. | Only changes which friend receives the extra 1 paisa; still totals identically. |
| ASSUMP-002 | Custom split participant shares must be strictly `> 0` minor units (`0` disallowed). | A friend owing `0` should simply be unchecked as a participant, keeping records concise. | Allowing `0` requires relaxing CHECK constraint and schema `minimum: 1` to `0`. |
| ASSUMP-003 | `settlements.status` is included with single allowed MVP value `'RECORDED'`. | Keeps schema explicit and forward-compatible without implying unconfirmed/pending UPI states exist in MVP. | Can be omitted in v1 or expanded in M8 if pending verification states are approved. |
| ASSUMP-004 | Individual expense and settlement amounts capped at `99,999,999,999` minor units (`≈ ₹99.99 crore`), keeping sums well within JS `Number.MAX_SAFE_INTEGER` and Kotlin `Long`. | Protects cross-platform JSON compatibility and prevents overflow during aggregation. | Higher limits would require string-encoded BigInt in JSON. |
| ASSUMP-005 | Soft deletion (`deletedAt`) is used for expenses and settlements instead of physical row deletion. | Preserves auditability and matches backup historical completeness. | Hard delete removes audit history but simplifies queries slightly. |
| ASSUMP-006 | Default trip currency is `INR` (minor unit exponent `2`, paise). Configurable per trip from an explicit ISO-4217 currency table in M2. | Blueprint explicitly uses INR paise as default example. | Affects currency formatting and decimal precision parsing. |
| ASSUMP-007 | Optional `paymentHandle` field on `Friend` stores a UPI VPA / payment note (no credentials/PINs) for convenience during UPI handoff. | Needed to build `upi://pay` URIs cleanly without re-typing each time. | If omitted, manager enters UPI ID on each handoff or shares plain text. |
| ASSUMP-008 | `metadata.json` `"name"` and `app/src/main/res/values/strings.xml` `app_name` were set to `"Smart Split Bills"` during M0 per platform metadata sync rules. | Platform requires non-empty project name matching Android launcher label. | Easy rename if owner prefers shorter home-screen label (e.g., `"Split Bills"`). |

---

## 3. Open Decisions Requiring Owner Approval

| ID | Question | Options | Needed By |
|---|---|---|---|
| **OD-001** | **Technology stack mismatch:** This AI Studio workspace (`/app/applet`) is a **native Android Kotlin + Jetpack Compose + Room** template (no React/Vite/Capacitor/Node app). | **RESOLVED — Option B Approved by Owner:** Web-first architecture using React + TypeScript + Vite + Responsive Web App + Vercel deployment + Capacitor for future Android packaging + shared pure-TS financial logic + offline-first local storage (Dexie/IndexedDB) + versioned manual JSON backup/restore. **Preservation rule:** This Android-only workspace (`/app/applet`) must be preserved as a reference workspace and must **not** be deleted, overwritten, or destructively converted. | **RESOLVED (2026-12-24)** |
| **OD-002** | **Git & GitHub repository connection:** This workspace has no `.git` directory, branch, or GitHub remote configured. How should source control be initialized? | Initialize Git and connect the intended GitHub remote in the standalone Web repository. Never force-push or claim push success without `git ls-remote` verification. | **OPEN — Before M1 push / Vercel deploy** |
| **OD-003** | **Single-trip backup restore behavior:** When importing a `SINGLE_TRIP` backup into a database that has multiple trips, should MVP support replacing only that matching trip ID, or restrict MVP restore to `ALL_DATA` replacement only? | **Option A:** `ALL_DATA` replaces all local data; `SINGLE_TRIP` replaces only matching `tripId` (or adds if absent, after preview).<br>**Option B:** Full replace only in M6. | **OPEN — Before M6** |
| **OD-004** | **Explicit sign-off on working assumptions `ASSUMP-001` through `ASSUMP-008`**, prioritizing financial rules (`ASSUMP-001`, `ASSUMP-002`, `ASSUMP-004`, `ASSUMP-006`) before M3/M4. | Assumptions remain **recommended (not confirmed requirements)** until explicitly approved or adjusted line by line. | **OPEN — Before M3/M4** |
| **OD-005** | **Android template unused dependencies:** Should M1 comment out unused template deps (`firebase-ai`, `firebase-appcheck-*`, `retrofit`, `okhttp`, `moshi-retrofit` converter) to shrink APK size, keeping `moshi` for backup JSON? | Yes (recommended for lean offline MVP) / Keep template defaults. | **Before M1** |
