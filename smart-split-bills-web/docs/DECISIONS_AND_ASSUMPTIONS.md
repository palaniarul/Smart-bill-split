# Decisions and Assumptions Register — Smart Split Bills (Web-First)

**Status:** M0 Baseline (Option B Approved)

---

## 1. Confirmed Owner Decisions

| ID | Area | Decision | Source |
|---|---|---|---|
| CD-01 | Platform | Both Android and Web (Vercel Web/PWA + Capacitor Android) | Blueprint §3 + Owner approval |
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
| CD-13 | Documentation | Markdown report after **every** milestone / prompt execution (shareable with ChatGPT) | Blueprint §3 + Owner instruction |
| CD-14 | Source control | GitHub; attempt safe automatic push after authorized commits | Blueprint §3 |
| CD-15 | Project isolation | Strictly **Smart Split Bills** only; preserve archived Android-only workspace untouched | Owner instruction |

---

## 2. Approved Working Policies (`ASSUMP-001`–`ASSUMP-007`)

Confirmed by the owner when approving the Web-first M0 baseline plan:

| ID | Policy | Rationale | Status |
|---|---|---|---|
| ASSUMP-001 | Equal split remainder `+1` minor unit assigned to first `r` participants sorted by **`friendId` ascending** (code-unit order, not `localeCompare`). | Deterministic, tap-order independent, rename-safe, cross-platform consistent. | **Approved** |
| ASSUMP-002 | Custom split participant shares must be strictly `> 0` minor units (`0` disallowed). | Friend owing `0` should simply be unchecked. | **Approved** |
| ASSUMP-003 | `settlements.status` included with single allowed MVP value `'RECORDED'`. | Explicit meaning; never implies unconfirmed UPI states. | **Approved** |
| ASSUMP-004 | Individual expense/settlement amounts capped at `99,999,999,999` minor units (`≈ ₹99.99 crore`). | Safely inside JS `Number.MAX_SAFE_INTEGER` and Kotlin `Long`. | **Approved** |
| ASSUMP-005 | Soft deletion (`deletedAt`) for expenses and settlements instead of physical row deletion. | Preserves historical auditability. | **Approved** |
| ASSUMP-006 | Default trip currency is `INR` (minor unit exponent `2`, paise), configurable per trip. | Matches blueprint default. | **Approved** |
| ASSUMP-007 | Optional `paymentHandle` on `Friend` for UPI VPA / payment instructions (no credentials/PINs). | Simplifies UPI handoff without retyping. | **Approved** |

*(Former Android-only `ASSUMP-008` about `metadata.json`/`strings.xml` stays in the preserved Android workspace.)*

---

## 3. Closed Decisions

| ID | Topic | Resolution | Date |
|---|---|---|---|
| **OD-001** | Technology stack (Native Android vs. Web-first) | **Option B Approved:** Web-first **React + TypeScript + Vite + Tailwind CSS + PWA + Dexie + Vitest + Vercel**, with **Capacitor** for future Android packaging. Android-only template workspace preserved untouched as reference. | 2026-12-24 |
| **OD-004** | Working assumptions `ASSUMP-001`–`ASSUMP-007` | **Approved as documented** with M0 Web-first setup confirmation. | 2026-12-24 |
| **OD-005** | Android template unused dependencies | **Retired / N/A** for Web-first repo (applies only to preserved Android workspace). | 2026-12-24 |

---

## 4. Remaining Open Decisions

| ID | Question | Options | Needed By |
|---|---|---|---|
| **OD-002** | **Git & GitHub repository:** Initialize `smart-split-bills-web/` as a standalone GitHub repository and provide target remote URL + default branch (e.g., `main`). | Create new GitHub repo `smart-split-bills`, push contents of `smart-split-bills-web/`, connect to Vercel, enable `git config core.hooksPath .githooks`. | **Before M1 push / Vercel deploy** |
| **OD-003** | **Single-trip backup restore behavior:** Should MVP allow replacing only a single matching `tripId` on `SINGLE_TRIP` import, or restrict restore to `ALL_DATA` replacement only? | **Option A:** `ALL_DATA` replaces all data; `SINGLE_TRIP` replaces matching `tripId` (or adds if absent, after preview).<br>**Option B:** Full replace only in M6. | **Before M6** |
