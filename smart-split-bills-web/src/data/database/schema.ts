import Dexie, { type Table } from 'dexie';
import {
  DEFAULT_CATEGORIES,
  type Category,
  type Expense,
  type ExpenseParticipant,
  type Friend,
  type Settlement,
  type Trip,
} from '../../domain/entities/types';

export const DEFAULT_DATABASE_NAME = 'smart-split-bills-db';
export const CURRENT_SCHEMA_VERSION = 1;

export interface MigrationDescriptor {
  readonly version: number;
  readonly description: string;
}

/**
 * Additive, non-destructive schema migration log.
 * Every future version bump MUST append an entry and register a `.version(n).stores(...).upgrade(...)`
 * step without dropping or silently altering historical user data.
 */
export const SCHEMA_MIGRATIONS: readonly MigrationDescriptor[] = [
  {
    version: 1,
    description:
      'Initial ledger schema: trips, friends, categories, expenses, expenseParticipants, settlements.',
  },
] as const;

export const V1_STORES = {
  trips: 'id, archivedAt, startDate, [archivedAt+startDate]',
  friends: 'id, tripId, archivedAt, [tripId+archivedAt]',
  categories: 'id, sortOrder, isDefault',
  expenses:
    'id, tripId, payerFriendId, categoryId, expenseDate, deletedAt, [tripId+deletedAt+expenseDate]',
  expenseParticipants: 'id, expenseId, friendId, &[expenseId+friendId]',
  settlements:
    'id, tripId, fromFriendId, toFriendId, settlementDate, deletedAt, [tripId+deletedAt+settlementDate], [tripId+fromFriendId+toFriendId+amountMinor+settlementDate]',
} as const;

export class SmartSplitBillsDB extends Dexie {
  trips!: Table<Trip, string>;
  friends!: Table<Friend, string>;
  categories!: Table<Category, string>;
  expenses!: Table<Expense, string>;
  expenseParticipants!: Table<ExpenseParticipant, string>;
  settlements!: Table<Settlement, string>;

  constructor(databaseName: string = DEFAULT_DATABASE_NAME) {
    super(databaseName);

    this.version(1).stores(V1_STORES);

    this.on('populate', async (tx) => {
      await tx.table('categories').bulkPut([...DEFAULT_CATEGORIES]);
    });
  }
}

export function createDatabase(databaseName: string = DEFAULT_DATABASE_NAME): SmartSplitBillsDB {
  return new SmartSplitBillsDB(databaseName);
}

/**
 * Ensures default categories exist without overwriting user-added/customized records.
 */
export async function ensureSeedCategories(db: SmartSplitBillsDB): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    for (const category of DEFAULT_CATEGORIES) {
      const existing = await db.categories.get(category.id);
      if (!existing) {
        await db.categories.put(category);
      }
    }
  });
}
