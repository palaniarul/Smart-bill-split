# Decisions and Assumptions Register — Smart Split Bills (Web-First)

**Status:** M0 Corrected Baseline (Independent Review Applied — 2026-12-24)

Strictly separates **(1) Confirmed Owner Decisions**, **(2) Recommended Assumptions (NOT confirmed requirements)**, **(3) Resolved Decisions**, and **(4) Unresolved Open Decisions**.

---

## 1. Confirmed Owner Decisions

| ID | Area | Confirmed Decision | Source |
|---|---|---|---|
| CD-01 | Platform & Architecture (`OD-001`) | **Option B — Web-first:** React + TypeScript + Vite + Responsive Web App + Vercel deployment + Capacitor for future Android packaging + shared pure-TS financial logic + offline-first local storage + versioned manual backup/restore. | Blueprint §3 + Explicit Owner Approval |
| CD-02 | Initial data protection | Local database (Dexie/IndexedDB) and manual JSON backup | Blueprint §3 |
| CD-03 | Future data protection | Automatic backup / cloud later | Blueprint §3 |
| CD-04 | User model | One trip manager; friends do not require accounts | Blueprint §3 |
| CD-05 | Trip model | Multiple independent trips | Blueprint §3 |
| CD-06 | Expenses | Payer and participants independently selectable | Blueprint §3 |
| CD-07 | Expense editing | Amount, payer, date, and participants editable | Blueprint §3 |
| CD-08 | Expense dates | Historical dates supported; default today's local date (`YYYY-MM-DD`) | Blueprint §3 |
| CD-09 | Settlements | Track explicit payments between friends | Blueprint §3 |
| CD-10 | Payment assistance | UPI / mobile-money payment handoff where available | Blueprint §3 |
| CD-11 | Reports | Balances, settlement summaries, expense charts | Blueprint §3 |
| CD-12 | Approach | Incremental milestone-based delivery | Blueprint §3 |
| CD-13 | Documentation | Markdown report after **every** milestone / prompt execution (shareable with ChatGPT) | Blueprint §3 + Owner Instruction |
| CD-14 | Source control | GitHub; attempt safe automatic push after authorized commits (never force-push) | Blueprint §3 |
| CD-15 | Project isolation & preservation | Strictly **Smart Split Bills** only. Existing Android-only workspace (`/app/applet`) is preserved as a reference workspace and must **not** be deleted, overwritten, or destructively converted. | Explicit Owner Direction |

---

## 2. Recommended Assumptions *(Pending Explicit Owner Sign-Off — NOT Confirmed Requirements)*

> **Correction Notice:** In the prior draft, `ASSUMP-001`–`ASSUMP-007` were prematurely marked "Approved". Per M0 independent review, **none** are silently promoted to confirmed requirements until explicitly approved or revised by the owner (`OD-004`).

| ID | Priority | Recommended Assumption | Rationale | Impact if Revised | Status |
|---|---|---|---|---|---|
| **ASSUMP-001** | **HIGH (Before M3/M4)** | Equal split remainder `+1` minor unit assigned to first `r` participants sorted by **`friendId` ascending** (deterministic code-unit order, not `localeCompare`). | Order-independent, rename-safe, locale-independent, identical across JS/Kotlin. | Changes tie-breaker target only (e.g., payer-first or input order); sum still exact. | **Recommended** |
| **ASSUMP-002** | **HIGH (Before M3/M4)** | Custom split participant shares must be strictly `> 0` minor units (`0` disallowed). | Friend owing `0` should simply be unchecked as a participant. | Allowing `0` requires changing schema `minimum: 1` → `0` and UI semantics. | **Recommended** |
| **ASSUMP-004** | **HIGH (Before M3/M4)** | Cap individual expense/settlement amounts at `99,999,999,999` minor units (`≈ ₹99.99 crore`). | Safely inside JS `Number.MAX_SAFE_INTEGER` and Kotlin `Long` during sums. | Higher caps require BigInt string encoding in JSON backup schema. | **Recommended** |
| **ASSUMP-006** | **HIGH (Before M2/M3)** | Default trip currency is `INR` (minor unit exponent `2`, paise), configurable per trip from an explicit ISO-4217 list. | Matches blueprint default example. | Affects decimal input parser & currency formatter. | **Recommended** |
| **ASSUMP-003** | Medium (Before M5) | Include `settlements.status` with single allowed MVP value `'RECORDED'`. | Explicit meaning; never implies unconfirmed/pending UPI state. | Can omit in v1 or expand in M8 if pending workflow added. | **Recommended** |
| **ASSUMP-005** | Medium (Before M3) | Soft deletion (`deletedAt`) for expenses and settlements instead of physical deletion. | Preserves historical auditability in DB and backups. | Hard delete removes audit history but simplifies ledger queries. | **Recommended** |
| **ASSUMP-007** | Medium (Before M2/M5) | Optional `paymentHandle` field on `Friend` for UPI VPA / payment note (no credentials/PINs). | Avoids retyping payment ID during UPI handoff. | If omitted, manager enters UPI handle per handoff or shares plain text. | **Recommended** |
| **ASSUMP-008** | N/A *(Android ref only)* | `metadata.json` `"name"` and `app/src/main/res/values/strings.xml` `app_name` set to `"Smart Split Bills"` in the preserved `/app/applet` Android workspace. | Required by AI Studio Android platform metadata sync rule. | Does **not** apply to the standalone Web-first repository. | **Preserved Ref Only** |

---

## 3. Resolved Decisions

| ID | Topic | Resolution | Date |
|---|---|---|---|
| **OD-001** | Technology stack mismatch (existing `/app/applet` Android-only template vs. dual Android + Web requirement) | **RESOLVED — Option B Approved.** Build a clean, separate Web-first project (**React + TypeScript + Vite + Responsive Web + Vercel + Capacitor for future Android packaging + shared pure-TS financial logic + offline-first local storage + versioned manual backup/restore**). Preserve `/app/applet` Android-only workspace untouched as a reference workspace; do **not** delete or destructively convert it. | 2026-12-24 |
| **OD-005** | Unused Android template dependencies (`firebase-ai`, `retrofit`, `okhttp`) | **RETIRED / N/A** for the standalone Web-first repository (relevant only if `/app/applet` Android template is ever resumed). | 2026-12-24 |

---

## 4. Unresolved Open Decisions

| ID | Question | Options / Action Required | Needed By |
|---|---|---|---|
| **OD-002** | **Git & GitHub repository setup:** Initialize Git inside the standalone Web repository and connect the intended GitHub remote + default branch (e.g., `main`). | Owner provides/creates target GitHub repo (e.g., `https://github.com/<owner>/smart-split-bills.git`). Never force-push or claim push succeeded without `git ls-remote` verification. | **OPEN — Before M1 commit/push & Vercel deploy** |
| **OD-003** | **Single-trip backup restore behavior:** When importing a `SINGLE_TRIP` backup into a multi-trip database, should MVP replace only the matching `tripId` (or add if absent), or restrict MVP restore to `ALL_DATA` full replacement only? | **Option A:** Scoped replace/add for `SINGLE_TRIP` + full replace for `ALL_DATA` (with preview).<br>**Option B:** `ALL_DATA` full replace only in MVP. | **OPEN — Before M6** |
| **OD-004** | **Explicit sign-off on `ASSUMP-001` through `ASSUMP-008`** (especially financial rules `ASSUMP-001`, `ASSUMP-002`, `ASSUMP-004`, `ASSUMP-006`). | Owner explicitly confirms each assumption as written or specifies revisions. | **OPEN — Before M3/M4** |
