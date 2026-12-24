import type { Category, EntityId } from '../../domain/entities/types';
import {
  CURRENT_SCHEMA_VERSION,
  ensureSeedCategories,
  type SmartSplitBillsDB,
} from '../database/schema';
import type {
  CategoryRepository,
  DatabaseHealthRepository,
  DatabaseHealthSnapshot,
} from './interfaces';

/**
 * M1 Foundation repository implementations only.
 * Trip, Friend, Expense, Settlement, and Backup implementations belong to M2–M6.
 */

export class DexieCategoryRepository implements CategoryRepository {
  constructor(private readonly db: SmartSplitBillsDB) {}

  async listAll(): Promise<readonly Category[]> {
    return this.db.categories.orderBy('sortOrder').toArray();
  }

  async getById(id: EntityId): Promise<Category | undefined> {
    return this.db.categories.get(id);
  }
}

export class DexieDatabaseHealthRepository implements DatabaseHealthRepository {
  constructor(private readonly db: SmartSplitBillsDB) {}

  async getHealthSnapshot(): Promise<DatabaseHealthSnapshot> {
    if (!this.db.isOpen()) {
      await this.db.open();
    }
    await ensureSeedCategories(this.db);

    const [trips, friends, categories, expenses, expenseParticipants, settlements] =
      await Promise.all([
        this.db.trips.count(),
        this.db.friends.count(),
        this.db.categories.count(),
        this.db.expenses.count(),
        this.db.expenseParticipants.count(),
        this.db.settlements.count(),
      ]);

    return {
      databaseName: this.db.name,
      schemaVersion: this.db.verno || CURRENT_SCHEMA_VERSION,
      counts: {
        trips,
        friends,
        categories,
        expenses,
        expenseParticipants,
        settlements,
      },
    };
  }
}
