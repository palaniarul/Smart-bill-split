# Financial Rules & Invariants — Smart Split Bills

**Status:** M0 Baseline  
**Priority:** CRITICAL — Zero tolerance for rounding drift, floating-point errors, or silent balance corruption.

---

## 1. Monetary Precision & Currency Representation

1. **Integer minor units only:** All monetary values in storage, domain calculations, and backup JSON are stored and computed as **signed/non-negative integers** in the currency's minor unit.
   - For `INR` (exponent `2`): `₹125.50` → `12550` paise; `₹1.00` → `100` paise; `₹0.01` → `1` paisa.
   - In Kotlin: `Long` (64-bit signed integer).
   - In TypeScript / JSON: safe integer strictly within `[-9007199254740991, 9007199254740991]` (and for individual expense/settlement amounts, strictly `>= 1` and `<= 99999999999` paise ≈ `₹99.99 crore` — see `ASSUMP-004` / `backup-format-v1.schema.json`).
2. **No floating-point arithmetic:** Never use `Float`, `Double`, or JS `number` division/multiplication directly on currency amounts during splitting, summing, or balance calculation.
3. **Input parsing:** Convert decimal user input strings (e.g., `"125.5"`, `"125.50"`, `"125"`) to minor units using exact string parsing (integer part × `10^exponent` + right-padded fractional part). Reject inputs with more fractional digits than the currency supports (e.g., `"10.125"` for `INR`).
4. **Single currency per trip (MVP):** Every expense and settlement within a trip must use the trip's `currencyCode`. Cross-currency trips and FX conversions are deferred to M8+. Default trip currency is `INR` (ISO 4217).
5. **Overflow protection:** Use checked arithmetic (`Math.addExact` / `Math.multiplyExact` on JVM, or range checks before operations) so extreme values fail loudly instead of silently wrapping.

---

## 2. Sign Convention & Balance Formula

Use **one consistent sign convention** everywhere (domain engine, database queries, APIs, reports, charts, and UI):

| Value | Meaning | UI Wording |
|---|---|---|
| `netBalanceMinor > 0` | Friend is owed money by the group | **To receive** (`+₹X.XX`) |
| `netBalanceMinor < 0` | Friend owes money to the group | **Owes** (`−₹X.XX`) |
| `netBalanceMinor == 0` | Friend is completely settled | **Settled** (`₹0.00`) |

### Per-Friend Accounting Formula

For a given trip and friend $f$, considering only **non-deleted** expenses and settlements:

- $\text{totalPaidMinor}(f) = \sum_{\substack{e \in \text{Expenses} \\ e.\text{payerFriendId} = f}} e.\text{totalAmountMinor}$
- $\text{totalShareMinor}(f) = \sum_{\substack{p \in \text{ExpenseParticipants} \\ p.\text{friendId} = f}} p.\text{shareAmountMinor}$
- $\text{settlementsSentMinor}(f) = \sum_{\substack{s \in \text{Settlements} \\ s.\text{fromFriendId} = f}} s.\text{amountMinor}$
- $\text{settlementsReceivedMinor}(f) = \sum_{\substack{s \in \text{Settlements} \\ s.\text{toFriendId} = f}} s.\text{amountMinor}$

$$\text{netBalanceMinor}(f) = \text{totalPaidMinor}(f) - \text{totalShareMinor}(f) + \text{settlementsSentMinor}(f) - \text{settlementsReceivedMinor}(f)$$

### Derived Display Fields
- $\text{amountToReceiveMinor}(f) = \max(0,\; \text{netBalanceMinor}(f))$
- $\text{amountOwedMinor}(f) = \max(0,\; -\text{netBalanceMinor}(f))$

### Trip-Level Zero-Sum Proof
- $\sum_f \text{totalPaidMinor}(f) = \sum_e e.\text{totalAmountMinor} = \sum_f \text{totalShareMinor}(f)$ (by Invariant 1)
- $\sum_f \text{settlementsSentMinor}(f) = \sum_s s.\text{amountMinor} = \sum_f \text{settlementsReceivedMinor}(f)$ (every settlement has one sender and one receiver in the same trip)
- Therefore: $\sum_f \text{netBalanceMinor}(f) = 0$ identically.

---

## 3. Expense Splitting Policies

### 3.1 Equal Split (`EQUAL`)
Given `totalAmountMinor` ($T > 0$) and a non-empty list of unique participant `friendId`s ($n \ge 1$):

1. Base share: $q = \lfloor T / n \rfloor$ (integer floor division).
2. Remainder: $r = T - (q \times n)$, where $0 \le r < n$.
3. **Deterministic remainder policy (`ASSUMP-001` — pending owner confirmation):**
   - Sort unique participants by **`friendId` ascending** (lexicographic UTF-16 code unit / ASCII order).
   - Assign `q + 1` minor units to the first `r` participants.
   - Assign `q` minor units to the remaining `n - r` participants.
   - *Why `friendId` ascending?* It is completely deterministic, order-independent (immune to UI checkbox tap order or friend rename), and guarantees identical output on both Kotlin and TypeScript engines.
4. **Worked example:** `10001` paise (`₹100.01`) split equally among `["f-a", "f-b", "f-c"]`:
   - $q = 3333$, $r = 2$.
   - Sorted: `f-a → 3334`, `f-b → 3334`, `f-c → 3333`.
   - Sum = `3334 + 3334 + 3333 = 10001` paise. Exact!

### 3.2 Custom Amount Split (`CUSTOM`)
Given `totalAmountMinor` ($T > 0$) and user-entered participant shares $(f_i, s_i)$:

1. Reject duplicate `friendId` entries.
2. Reject empty participant list ($n = 0$).
3. Reject any negative share ($s_i < 0$). Zero share ($s_i = 0$) rule is recorded as `ASSUMP-002`: **disallow `s_i == 0` for MVP** (if a friend owes nothing, they are not participating; keeps participant rows meaningful and clean). Pending owner confirmation.
4. Require exact equality: $\sum_{i=1}^{n} s_i = T$.
5. **Reject mismatches.** If the sum differs by even `1` minor unit (e.g., `10000` vs `10001`), reject with an explicit validation error showing the exact delta (`+₹0.01` over or `−₹0.01` remaining). **Never silently adjust user-entered amounts.**

---

## 4. Payer Independence & Editing Rules

1. **Payer ≠ Participant allowed:** `payerFriendId` and `participants[]` are stored separately. A payer may be excluded from `participants[]` (e.g., paid `₹600` for taxi shared by 3 others → payer `netBalance += 60000`, each participant `netBalance -= 20000`).
2. **Archived friends:**
   - Cannot be silently removed from historical expenses.
   - Remain visible in historical expense details, balance ledger, and reports (badged *Archived*).
   - When editing an old expense that already included an archived friend, that historical participation is preserved unless the manager explicitly changes it.
   - New expenses default to showing active friends only (with explicit warning if attempting to assign an archived friend).
3. **Atomic expense editing:** Changing amount, payer, date, split method, or participants updates the `Expense` row and replaces/updates all `ExpenseParticipant` rows inside a single atomic transaction. Failure rolls back completely.
4. **Removing a participant during edit:** Must never silently discard or reallocate shares without explicit recalculation preview and manager save confirmation:
   - In `EQUAL` mode: preview shows recalculated equal shares for remaining participants before save.
   - In `CUSTOM` mode: removing a participant leaves the sum mismatched until the manager explicitly enters shares summing to `totalAmountMinor`.
5. **Expense deletion:** Soft delete (`deletedAt` timestamp) with confirmation dialog so historical audit trails can be preserved or inspected. Soft-deleted expenses are excluded from all balance and report calculations.

---

## 5. Settlement Rules

1. **Independent record:** A settlement is stored in `settlements`, separate from `expenses`, and never modifies historical expenses.
2. **Distinct friends:** `fromFriendId != toFriendId`, and both must belong to the same `tripId`.
3. **Positive amount:** `amountMinor > 0`.
4. **Single effect:** Each non-deleted settlement credits `fromFriendId` (`+amountMinor`) and debits `toFriendId` (`-amountMinor`) **exactly once**.
5. **No auto-confirmation on UPI handoff:** Launching a `upi://` intent, copying instructions, or sharing a reminder NEVER creates or modifies a settlement record.
6. **Duplicate prevention:** Confirmation step before saving + warning if an identical `(tripId, fromFriendId, toFriendId, amountMinor, settlementDate)` already exists + idempotent client-generated `id`.
7. **Suggested settlement directions (reports):** Computed greedily from current non-zero net balances (match largest debtor with largest creditor, deterministic tie-break by `friendId` ascending). Suggestions are advisory only and never alter the ledger until the manager explicitly records each payment.
8. **Editing expenses after settlements:** Recalculates net balances from the full ledger cleanly. Settlements stay untouched as actual historical payments.

---

## 6. Validation Reject Rules

| Rule | Invalid Input | Required Outcome |
|---|---|---|
| Amount | `0`, negative, NaN, float/extra decimals, overflow | Reject with clear message |
| Custom split sum | `sum(shares) != totalAmountMinor` (even ±1 minor unit) | Reject; show exact difference |
| Duplicate participant | Same `friendId` listed twice in one expense | Reject |
| Empty participants | `participants.length == 0` | Reject |
| Cross-trip reference | `payerFriendId`, participant, or settlement friend from another trip | Reject |
| Self-settlement | `fromFriendId == toFriendId` | Reject |
| Currency mismatch | Expense `currencyCode != trip.currencyCode` | Reject |
| Date format | Non-`YYYY-MM-DD` or invalid calendar date (e.g., `2026-02-30`) | Reject |
| Future-proof note | Expense dated before `trip.startDate` | **ALLOW** (confirmed requirement) |

---

## 7. Mandatory Financial Invariants (Automated Test Suite)

All 9 invariants must have automated tests (see `docs/TEST_STRATEGY.md`):

1. **Share sum invariant:** For every expense, $\sum p.\text{shareAmountMinor} = e.\text{totalAmountMinor}$.
2. **Zero-sum invariant:** For every trip, $\sum_f \text{netBalanceMinor}(f) = 0$.
3. **Settlement conservation:** Recording any valid settlement preserves $\sum_f \text{netBalanceMinor}(f) = 0$ and shifts sender by `+A` and receiver by `−A` only.
4. **Edit recalculation invariant:** Editing an expense updates affected friends' balances accurately with no stale cached totals remaining.
5. **Explicit reallocation invariant:** Removing a participant reallocates shares only via an explicit user-approved split (`EQUAL` preview or valid `CUSTOM` entry).
6. **Historical immutability invariant:** Adding/editing/deleting an expense or archiving a friend never mutates unrelated historical expenses.
7. **Precision invariant:** Repeated splits, additions, and large amounts (up to safe limits) never lose or fabricate a single minor unit.
8. **Invalid input rejection invariant:** Zero, negative, mismatched custom splits, duplicate participants, self-settlements, and invalid dates are rejected without side effects.
9. **Idempotency / non-duplication invariant:** Retrying/repeating the same operation with the same ID or double-submitting does not create duplicate financial records.

---

## 8. Date Handling Rules

- Date-only fields: `Trip.startDate`, `Trip.endDate`, `Expense.expenseDate`, `Settlement.settlementDate`.
- Format: strictly `YYYY-MM-DD` (validated against Gregorian calendar).
- Default expense/settlement date: device's **local** current calendar date (`LocalDate.now()` in Kotlin; local year/month/day getters in TS — **never** `new Date().toISOString().slice(0, 10)` because that returns UTC!).
- Display formatting formats the parsed calendar components directly without timezone shifting.
- Audit timestamps (`createdAt`, `updatedAt`, `archivedAt`, `deletedAt`): UTC ISO-8601 instant strings (`YYYY-MM-DDTHH:mm:ss.sssZ`).
