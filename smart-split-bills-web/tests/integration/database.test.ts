import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES } from '../../src/domain/entities/types';
import {
  CURRENT_SCHEMA_VERSION,
  SCHEMA_MIGRATIONS,
  V1_STORES,
  createDatabase,
  ensureSeedCategories,
  type SmartSplitBillsDB,
} from '../../src/data/database/schema';
import {
  DexieCategoryRepository,
  DexieDatabaseHealthRepository,
} from '../../src/data/repositories/dexieRepositories';

const createdDbNames: string[] = [];

function nextDbName(): string {
  const name = `ssb-test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  createdDbNames.push(name);
  return name;
}

afterEach(async () => {
  while (createdDbNames.length > 0) {
    const name = createdDbNames.pop();
    if (name) {
      await Dexie.delete(name);
    }
  }
});

describe('M1 Dexie database foundation & migrations', () => {
  it('opens v1 schema with all 6 stores and seeds default categories', async () => {
    const db: SmartSplitBillsDB = createDatabase(nextDbName());
    const healthRepo = new DexieDatabaseHealthRepository(db);
    const categoryRepo = new DexieCategoryRepository(db);

    const snapshot = await healthRepo.getHealthSnapshot();
    expect(snapshot.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(SCHEMA_MIGRATIONS[0]?.version).toBe(1);
    expect(snapshot.counts).toEqual({
      trips: 0,
      friends: 0,
      categories: DEFAULT_CATEGORIES.length,
      expenses: 0,
      expenseParticipants: 0,
      settlements: 0,
    });

    const categories = await categoryRepo.listAll();
    expect(categories.map((c) => c.id)).toEqual(DEFAULT_CATEGORIES.map((c) => c.id));
    db.close();
  });

  it('seeds missing default categories idempotently without overwriting customized names', async () => {
    const db = createDatabase(nextDbName());
    await db.open();
    await db.categories.update('cat_food', { name: 'Dining & Cafes' });
    await ensureSeedCategories(db);

    const food = await db.categories.get('cat_food');
    expect(food?.name).toBe('Dining & Cafes');
    expect(await db.categories.count()).toBe(DEFAULT_CATEGORIES.length);
    db.close();
  });

  it('enforces unique compound index on [expenseId+friendId]', async () => {
    const db = createDatabase(nextDbName());
    await db.open();

    await db.expenseParticipants.add({
      id: 'ep-1',
      expenseId: 'exp-1',
      friendId: 'f-1',
      shareAmountMinor: 5000,
    });

    await expect(
      db.expenseParticipants.add({
        id: 'ep-2',
        expenseId: 'exp-1',
        friendId: 'f-1',
        shareAmountMinor: 5000,
      }),
    ).rejects.toThrow();

    db.close();
  });

  it('supports additive non-destructive v1 -> v2 migration preserving existing trip rows', async () => {
    const dbName = nextDbName();
    const v1 = createDatabase(dbName);
    await v1.open();
    await v1.trips.put({
      id: 'trip-1',
      name: 'Goa',
      currencyCode: 'INR',
      startDate: '2026-12-01',
      endDate: null,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      archivedAt: null,
    });
    v1.close();

    // Simulate a future additive schema v2 adding an optional field without deleting v1 records.
    const v2 = new Dexie(dbName);
    v2.version(1).stores(V1_STORES);
    v2.version(2)
      .stores({
        ...V1_STORES,
        trips: 'id, archivedAt, startDate, [archivedAt+startDate], currencyCode',
      })
      .upgrade(async (tx) => {
        await tx
          .table('trips')
          .toCollection()
          .modify((trip: { notes?: string | null }) => {
            trip.notes = trip.notes ?? null;
          });
      });

    await v2.open();
    const preserved = await v2.table('trips').get('trip-1');
    expect(preserved?.name).toBe('Goa');
    expect(preserved?.currencyCode).toBe('INR');
    expect(preserved?.notes).toBeNull();
    expect(v2.verno).toBe(2);
    v2.close();
  });

  it('rolls back a failed v1 -> v2 migration without losing v1 records', async () => {
    const dbName = nextDbName();
    const v1 = createDatabase(dbName);
    await v1.open();
    await v1.trips.put({
      id: 'trip-safe',
      name: 'Coorg',
      currencyCode: 'INR',
      startDate: '2026-12-10',
      endDate: null,
      createdAt: '2026-12-10T00:00:00.000Z',
      updatedAt: '2026-12-10T00:00:00.000Z',
      archivedAt: null,
    });
    v1.close();

    const failingV2 = new Dexie(dbName);
    failingV2.version(1).stores(V1_STORES);
    failingV2
      .version(2)
      .stores(V1_STORES)
      .upgrade(async () => {
        throw new Error('Simulated migration failure');
      });

    await expect(failingV2.open()).rejects.toThrow('Simulated migration failure');
    failingV2.close();

    // Reopening at v1 confirms schema version and historical record stayed intact.
    const reopened = createDatabase(dbName);
    await reopened.open();
    expect(reopened.verno).toBe(1);
    const intactTrip = await reopened.trips.get('trip-safe');
    expect(intactTrip?.name).toBe('Coorg');
    reopened.close();
  });
});
