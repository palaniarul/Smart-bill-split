import type {
  BackupEnvelopeV1,
  Category,
  EntityId,
  Expense,
  ExpenseParticipant,
  Friend,
  Settlement,
  Trip,
} from '../../domain/entities/types';

/**
 * Pure persistence contracts separating domain/application logic from Dexie/IndexedDB.
 * Enables future migration to Capacitor native SQLite without rewriting domain logic.
 * Full CRUD implementations are scheduled across M2–M6.
 */

export interface TripRepository {
  getById(id: EntityId): Promise<Trip | undefined>;
  listAll(): Promise<readonly Trip[]>;
  save(trip: Trip): Promise<void>;
}

export interface FriendRepository {
  getById(id: EntityId): Promise<Friend | undefined>;
  listByTrip(tripId: EntityId): Promise<readonly Friend[]>;
  save(friend: Friend): Promise<void>;
}

export interface CategoryRepository {
  listAll(): Promise<readonly Category[]>;
  getById(id: EntityId): Promise<Category | undefined>;
}

export interface ExpenseWithParticipants {
  readonly expense: Expense;
  readonly participants: readonly ExpenseParticipant[];
}

export interface ExpenseRepository {
  getWithParticipants(expenseId: EntityId): Promise<ExpenseWithParticipants | undefined>;
  listByTrip(tripId: EntityId, includeDeleted?: boolean): Promise<readonly Expense[]>;
  saveAtomic(record: ExpenseWithParticipants): Promise<void>;
}

export interface SettlementRepository {
  getById(id: EntityId): Promise<Settlement | undefined>;
  listByTrip(tripId: EntityId, includeDeleted?: boolean): Promise<readonly Settlement[]>;
  save(settlement: Settlement): Promise<void>;
}

export interface BackupRepository {
  exportAll(appVersion: string): Promise<BackupEnvelopeV1>;
  exportTrip(tripId: EntityId, appVersion: string): Promise<BackupEnvelopeV1>;
  restoreAllAtomic(payload: BackupEnvelopeV1): Promise<void>;
}

export interface DatabaseTableCounts {
  readonly trips: number;
  readonly friends: number;
  readonly categories: number;
  readonly expenses: number;
  readonly expenseParticipants: number;
  readonly settlements: number;
}

export interface DatabaseHealthSnapshot {
  readonly databaseName: string;
  readonly schemaVersion: number;
  readonly counts: DatabaseTableCounts;
}

export interface DatabaseHealthRepository {
  getHealthSnapshot(): Promise<DatabaseHealthSnapshot>;
}
