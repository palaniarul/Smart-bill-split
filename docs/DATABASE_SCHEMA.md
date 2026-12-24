# Database Schema — Smart Split Bills

**Status:** M0 Baseline  
**Canonical Cross-Platform Backup Schema:** [docs/schemas/backup-format-v1.schema.json](schemas/backup-format-v1.schema.json)

Balances and report aggregates are **never stored as authoritative tables or columns**. They are always derived deterministically from the ledger (`expenses`, `expense_participants`, `settlements`).

---

## 1. Entity Relationship Diagram

```text
trips (1) ──────────< friends (N)
trips (1) ──────────< expenses (N)
trips (1) ──────────< settlements (N)

categories (1) ─────< expenses (N)   [optional: categoryId nullable]

friends (1) ────────< expenses (N)              [payerFriendId — independent]
expenses (1) ───────< expense_participants (N)  [ON DELETE CASCADE on hard purge only]
friends (1) ────────< expense_participants (N)  [ON DELETE RESTRICT]

friends (1) ────────< settlements (N)           [fromFriendId — RESTRICT]
friends (1) ────────< settlements (N)           [toFriendId — RESTRICT]
```

---

## 2. Table Definitions

### 2.1 `trips`
| Column | Type | Nullable | Constraints / Notes |
|---|---|---|---|
| `id` | String (UUID v4) | No | Primary Key |
| `name` | String | No | Non-blank trimmed, 1–120 chars |
| `currencyCode` | String (ISO 4217) | No | Default `'INR'`; uppercase 3-letter code |
| `startDate` | String (`YYYY-MM-DD`) | No | Local date-only string |
| `endDate` | String (`YYYY-MM-DD`) | Yes | If set, `endDate >= startDate` |
| `createdAt` | String (ISO-8601 UTC) | No | Audit creation timestamp |
| `updatedAt` | String (ISO-8601 UTC) | No | Audit last-modified timestamp |
| `archivedAt` | String (ISO-8601 UTC) | Yes | Null = active; non-null = archived |

Indexes: `(archivedAt, startDate DESC)` for listing active/archived trips newest-first.

### 2.2 `friends`
| Column | Type | Nullable | Constraints / Notes |
|---|---|---|---|
| `id` | String (UUID v4) | No | Primary Key |
| `tripId` | String (UUID v4) | No | FK → `trips.id` (`RESTRICT`) |
| `displayName` | String | No | Non-blank trimmed, 1–80 chars |
| `paymentHandle` | String | Yes | Optional UPI ID / payment note (no credentials/PINs; see `SECURITY_PRIVACY.md`) |
| `createdAt` | String (ISO-8601 UTC) | No | Audit creation timestamp |
| `updatedAt` | String (ISO-8601 UTC) | No | Audit last-modified timestamp |
| `archivedAt` | String (ISO-8601 UTC) | Yes | Null = active; non-null = archived (preserves all history) |

Indexes:
- `(tripId, archivedAt, displayName ASC)` — active/archived friend lists per trip.
- Unique constraint `(tripId, id)` recommended in SQLite to support optional composite foreign keys preventing cross-trip references at the DB level as well as in domain validation.

### 2.3 `categories`
| Column | Type | Nullable | Constraints / Notes |
|---|---|---|---|
| `id` | String | No | Primary Key (stable slugs for defaults, e.g., `cat_food`, or UUID for custom) |
| `name` | String | No | Non-blank trimmed, 1–50 chars |
| `iconKey` | String | No | Logical icon token (e.g., `restaurant`, `directions_car`), not platform drawable ID |
| `sortOrder` | Integer | No | Deterministic ordering (`>= 0`) |
| `isDefault` | Boolean | No | Default seed categories vs. user-created |

Default seed categories (M1/M3): `Food & Dining`, `Transport`, `Accommodation`, `Activities`, `Shopping`, `Groceries`, `Utilities`, `Other`.

### 2.4 `expenses`
| Column | Type | Nullable | Constraints / Notes |
|---|---|---|---|
| `id` | String (UUID v4) | No | Primary Key |
| `tripId` | String (UUID v4) | No | FK → `trips.id` (`RESTRICT`) |
| `description` | String | No | Non-blank trimmed, 1–160 chars |
| `totalAmountMinor` | Integer (`Long`) | No | CHECK `> 0` |
| `currencyCode` | String (ISO 4217) | No | Must match parent `trip.currencyCode` (MVP) |
| `payerFriendId` | String (UUID v4) | No | FK → `friends.id` (`RESTRICT`); **must belong to same `tripId`** |
| `expenseDate` | String (`YYYY-MM-DD`) | No | Local date-only string; may precede `trip.startDate` |
| `splitMethod` | Enum String | No | `'EQUAL'` or `'CUSTOM'` |
| `categoryId` | String | Yes | FK → `categories.id` (`SET NULL`) |
| `notes` | String | Yes | Optional, max 1000 chars |
| `createdAt` | String (ISO-8601 UTC) | No | Audit creation timestamp |
| `updatedAt` | String (ISO-8601 UTC) | No | Audit last-modified timestamp |
| `deletedAt` | String (ISO-8601 UTC) | Yes | Soft delete timestamp (null = active ledger record) |

Indexes:
- `(tripId, deletedAt, expenseDate DESC, createdAt DESC)` — main trip expense feed.
- `(tripId, payerFriendId, deletedAt)` — payer contribution queries.
- `(tripId, categoryId, deletedAt)` — category report aggregation.

### 2.5 `expense_participants`
| Column | Type | Nullable | Constraints / Notes |
|---|---|---|---|
| `id` | String (UUID v4) | No | Primary Key |
| `expenseId` | String (UUID v4) | No | FK → `expenses.id` (`CASCADE` on physical purge only) |
| `friendId` | String (UUID v4) | No | FK → `friends.id` (`RESTRICT`); **must belong to same `tripId` as expense** |
| `shareAmountMinor` | Integer (`Long`) | No | CHECK `> 0` (see `ASSUMP-002`) |

Constraints & Indexes:
- **UNIQUE** `(expenseId, friendId)` — prevents duplicate participant allocations for one expense.
- Index `(friendId)` — speeds up per-friend history and deletion guards.

### 2.6 `settlements`
| Column | Type | Nullable | Constraints / Notes |
|---|---|---|---|
| `id` | String (UUID v4) | No | Primary Key |
| `tripId` | String (UUID v4) | No | FK → `trips.id` (`RESTRICT`) |
| `fromFriendId` | String (UUID v4) | No | FK → `friends.id` (`RESTRICT`); paying friend |
| `toFriendId` | String (UUID v4) | No | FK → `friends.id` (`RESTRICT`); receiving friend; CHECK `fromFriendId != toFriendId` |
| `amountMinor` | Integer (`Long`) | No | CHECK `> 0` |
| `currencyCode` | String (ISO 4217) | No | Must match parent `trip.currencyCode` (MVP) |
| `settlementDate` | String (`YYYY-MM-DD`) | No | Local date-only string |
| `paymentMethod` | Enum String | Yes | `'UPI'`, `'CASH'`, `'BANK_TRANSFER'`, `'CARD'`, `'OTHER'` |
| `reference` | String | Yes | Optional UTR / receipt / ref string (max 100 chars) |
| `notes` | String | Yes | Optional notes (max 1000 chars) |
| `status` | Enum String | No | `'RECORDED'` only in MVP (explicit manager entry; UPI handoff never writes this table). Kept explicit for future M8 workflows if needed; see `ASSUMP-003`. |
| `createdAt` | String (ISO-8601 UTC) | No | Audit creation timestamp |
| `updatedAt` | String (ISO-8601 UTC) | No | Audit last-modified timestamp |
| `deletedAt` | String (ISO-8601 UTC) | Yes | Soft delete timestamp (null = active ledger record) |

Indexes:
- `(tripId, deletedAt, settlementDate DESC, createdAt DESC)` — settlement history per trip.
- `(tripId, fromFriendId, toFriendId, amountMinor, settlementDate)` — duplicate-entry warning lookup.

---

## 3. Referential Integrity & Cross-Trip Isolation

1. `expenses.payerFriendId` MUST reference a friend with the same `tripId` as the expense.
2. Every `expense_participants.friendId` MUST reference a friend with the same `tripId` as the parent expense.
3. Both `settlements.fromFriendId` and `settlements.toFriendId` MUST reference friends with the same `tripId` as the settlement.
4. `expenses.currencyCode` and `settlements.currencyCode` MUST match the parent `trip.currencyCode`.
5. **No cascade-deleting friends or trips** with financial history. Friend archival sets `archivedAt`; trip archival sets `archivedAt`.

---

## 4. Transaction Boundaries

| Operation | Entities Touched Atomically |
|---|---|
| Create expense | Insert `expenses` + insert all `expense_participants` |
| Edit expense | Update `expenses` + delete old `expense_participants` + insert new `expense_participants` (verify share sum == `totalAmountMinor` inside transaction) |
| Soft-delete expense | Update `expenses.deletedAt` (and `updatedAt`) |
| Record settlement | Check duplicates (warned in UI), insert `settlements` |
| Restore backup (`REPLACE_ALL`) | After full validation & preview confirmation: clear target tables + insert `categories`, `trips`, `friends`, `expenses`, `expense_participants`, `settlements` in a single atomic transaction |
| Restore backup (`REPLACE_TRIP`) | Deferred decision (`OD-003`): if supported, scope delete+insert strictly to the chosen `tripId` inside a single transaction |

---

## 5. Platform Mapping Notes

### Option A — Android Room (SQLite)
- Enable `PRAGMA foreign_keys = ON` (Room enforces declared `@ForeignKey` constraints).
- Store `schemaLocation` exports via KSP (`room.schemaLocation`) and test every version bump with `MigrationTestHelper` or Robolectric migration tests.
- **Never** use `.fallbackToDestructiveMigration()` in production builds.
- Use `database.withTransaction { ... }` for all multi-row writes.

### Option B — Web/Capacitor Dexie (IndexedDB)
- IndexedDB does **not** natively enforce SQL foreign keys or CHECK constraints; all referential, cross-trip, uniqueness, and sum checks MUST run in the application/repository layer before commit inside `db.transaction('rw', ...)`.
- Index specs mirror the lists above (e.g., `expenses: 'id, tripId, [tripId+deletedAt+expenseDate], payerFriendId, categoryId'`).
- Use Dexie `.version(N).stores(...).upgrade(tx => ...)` for non-destructive forward migrations.

---

## 6. Migration Strategy

1. Schema starts at `schemaVersion = 1` in M1.
2. Every schema change increments the integer version by 1 and adds an explicit, non-destructive migration (`v1 → v2`, etc.).
3. Existing user data (including historical dates, archived friends, soft-deleted expenses) must survive every migration intact.
4. Migrations must be covered by automated tests using realistic populated fixtures from the prior schema version.
5. Backup format version (`backupFormatVersion`) evolves independently when serialized JSON fields change; older supported backup versions should gain explicit upcasters before validation.
