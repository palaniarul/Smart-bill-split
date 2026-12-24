# Technical Architecture — Smart Split Bills

**Status:** M0 Baseline — **Stack Conflict Pending Owner Decision (`OD-001`)**

---

## 1. Repository Reality vs. Blueprint Proposal

Inspection of the current workspace during M0 revealed a material difference between the master handoff blueprint's proposed stack and the actual repository template:

| Layer | Blueprint Proposal | Actual Workspace (Verified M0) |
|---|---|---|
| Platform Target | Web/PWA + Android via Capacitor | Native Android only |
| Language & UI | React + TypeScript + Tailwind CSS | Kotlin `2.4.21` + Jetpack Compose (Material 3 BOM `2026.06.01`) |
| Build Tool / Package Manager | Vite + npm | Gradle `9.3.1` (Kotlin DSL) + `gradle/libs.versions.toml` |
| Local Database | IndexedDB via Dexie | Room `2.7.0` (SQLite) + KSP `2.3.14` (pre-configured, no schema yet) |
| Serialization | Runtime schema validation (e.g., Zod) | Moshi `1.15.2` + KSP codegen (pre-configured) |
| Networking (unused in MVP) | None required for MVP | Retrofit `2.12.0` / OkHttp `4.10.0` (template default) |
| AI / Firebase (unused in MVP) | None | Firebase BoM `35.1.0` (`firebase-ai`, App Check) pre-configured; `firestore` & `auth` commented out |
| Testing | Vitest + UI/integration tools | JUnit `4.13.2`, Robolectric `4.16.1` (`sdk = 36`), Compose UI Test (`junit4`) |
| Android SDK | Not yet initialized | `compileSdk = 37`, `targetSdk = 37`, `minSdk = 24`, Java `11` bytecode, JDK `21` runtime |
| Hosting / Distribution | Vercel (Web) + APK (Android) | AI Studio Android APK builder / streaming emulator |
| Git / Remote | GitHub repository | **Not initialized** (no `.git`, no branch, no remote) |

---

## 2. Stack Options for Owner Decision (`OD-001`)

Because the owner's confirmed decision `CD-01` requires **both Android and Web**, we present two honest options without silently switching stacks:

### Option A — Dual Native/Web with Shared Contract (Keep This Repo for Android)
- Keep this workspace as the **native Android** app (Kotlin + Jetpack Compose + Room SQLite).
- Implement pure Kotlin domain logic (zero Android imports) with Robolectric/JUnit tests.
- Build a companion **Web/PWA** app (React + TypeScript + Vite + IndexedDB/Dexie + Vitest) in a separate Web repository, or later.
- Bridge both platforms via the canonical **`backup-format-v1.schema.json`** contract and identical financial rule specification (`docs/FINANCIAL_RULES.md`).
- **Pros:** Native SQLite transactions and foreign-key enforcement (`Room`), native Material 3 UX, native Android UPI intents, zero fighting against the AI Studio Android build environment.
- **Cons:** Two UI/domain codebases to maintain if Web is built later; Web cannot be deployed directly from this Android-only workspace.

### Option B — Single Web/Capacitor Codebase (Switch Repository)
- Move development to a React + TypeScript + Vite + Tailwind CSS + Capacitor + Dexie repository (outside this native Android template).
- **Pros:** Single UI and financial engine codebase; deploys to Vercel for Web and wraps for Android via Capacitor.
- **Cons:** Incompatible with this native Android AI Studio workspace (no Node/Vite web app template here); WebView IndexedDB requires careful plugin/persistence handling; requires re-creating the project elsewhere.

> **M0 Stance:** All documentation in `docs/` defines the **platform-agnostic domain rules, logical schema, and backup contract first**, with concrete mapping notes for **both** Room (Option A) and Dexie (Option B). No M1 application code will be written until `OD-001` is confirmed.

---

## 3. Platform Storage Isolation Warning

Whether Option A (Room + Web IndexedDB) or Option B (Capacitor WebView IndexedDB + Browser IndexedDB) is chosen:

- **Android local storage and Web browser IndexedDB are completely separate databases.**
- Data recorded on one platform does **not** automatically appear on the other.
- The UI must never imply automatic cloud or cross-device sync in the MVP.
- **Versioned manual JSON export/import (`backup-format-v1`)** is the official MVP bridge between devices and platforms.

---

## 4. Clean Layered Architecture

Regardless of Option A or Option B, the application strictly enforces four layers with inward-pointing dependencies:

```text
┌──────────────────────────────────────────────────────────┐
│  Presentation Layer                                      │
│  Screens, Compose/React Components, Forms, Navigation,   │
│  Charts, UI State (ViewModel / StateFlow or hooks)       │
└────────────────────────────┬─────────────────────────────┘
                             │ calls
┌────────────────────────────▼─────────────────────────────┐
│  Application Layer                                       │
│  Use Cases: Trip, Friend, Expense, Settlement, Reports,  │
│  Backup Export / Preview / Restore                       │
└────────────────────────────┬─────────────────────────────┘
                             │ orchestrates
┌────────────────────────────▼─────────────────────────────┐
│  Domain Layer  (PURE — zero UI / DB / framework imports) │
│  Entities, Minor-Unit Money, Equal/Custom Split Engine,  │
│  Balance Calculator, Settlement Suggester, Validators,   │
│  Local Date (YYYY-MM-DD) helpers, Currency Formatter     │
└────────────────────────────▲─────────────────────────────┘
                             │ implements interfaces
┌────────────────────────────┴─────────────────────────────┐
│  Data Layer                                              │
│  Repository Interfaces & Implementations,                │
│  Database (Room SQLite or Dexie IndexedDB),              │
│  Transactions, Migrations, Backup Serializers/Validators │
└──────────────────────────────────────────────────────────┘
```

### Layer Boundary Rules
1. **Domain Layer** MUST NOT depend on Compose, Android `Context`, Room, React, Dexie, or networking libraries. This makes financial invariants fast and trivial to test in isolation.
2. **Application Layer** coordinates validation, domain calculations, and atomic repository transactions (e.g., updating an expense + replacing participant shares in one transaction).
3. **Data Layer** hides storage mechanics behind repository interfaces (`TripRepository`, `FriendRepository`, `ExpenseRepository`, `SettlementRepository`, `CategoryRepository`, `BackupRepository`), allowing future migration (e.g., Dexie → native SQLite, or local → cloud sync) without rewriting domain rules.
4. **Presentation Layer** never computes authoritative financial totals inline inside UI components; it renders derived models produced by the domain layer.

---

## 5. Key Cross-Cutting Design Decisions

- **Monetary Representation:** Integer minor units (`Long` in Kotlin; safe integer within `±9,007,199,254,740,991` in JS/TS JSON).
- **Date Representation:** ISO calendar date string `YYYY-MM-DD` for trip/expense/settlement dates (no timezone conversion). Audit timestamps (`createdAt`, `updatedAt`, `archivedAt`, `deletedAt`) use UTC ISO-8601 instant strings (`YYYY-MM-DDTHH:mm:ss.sssZ`).
- **ID Generation:** Opaque UUID v4 strings generated client-side so records remain collision-free during cross-device backup/restore and future sync.
- **No Authoritative Cached Totals:** Balances, total spent, and chart series are always computed from the ledger (`expenses`, `expense_participants`, `settlements`).
- **Transactions:** Every multi-row mutation (create/edit expense + participants, restore backup) executes inside a single database transaction.
- **Duplicate Action Protection:** Form submissions generate a single operation guarded by UI submission lock + transactional write + optional client-supplied `id` / idempotency token check.
- **UPI / Payment Handoff:** Constructed as a plain `upi://pay?...` intent URI (Option A: `Intent.ACTION_VIEW`; Option B: anchor/Capacitor handoff). Always treated as an external handoff; never updates settlement state automatically.

---

## 6. Dependency Audit Notes (Current Template)

In Option A (native Android), several template dependencies exist in `app/build.gradle.kts` that are **not needed for MVP** (`firebase-ai`, `firebase-appcheck-*`, `retrofit`, `converter-moshi`, `okhttp`, `logging-interceptor`). During M1 cleanup (only if approved), unused dependencies should be commented out to reduce APK size and avoid unnecessary network permissions/surface area — while preserving `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` in `metadata.json` as required by the platform.
