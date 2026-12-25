import type { Category, EntityId, Friend, Trip, TripFriend } from '../../domain/entities/types';
import {
  validateFriendInput,
  validateTripInput,
  type FriendInput,
  type TripInput,
} from '../../domain/validation/guards';
import {
  CURRENT_SCHEMA_VERSION,
  ensureSeedCategories,
  type SmartSplitBillsDB,
} from '../database/schema';
import {
  RepositoryValidationError,
  type CategoryRepository,
  type DatabaseHealthRepository,
  type DatabaseHealthSnapshot,
  type FriendListOptions,
  type FriendRepository,
  type FriendWithLink,
  type TripRepository,
} from './interfaces';

function generateEntityId(): EntityId {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function nowUtcIso(): string {
  return new Date().toISOString();
}

function firstErrorMessage(errors: Readonly<Record<string, string>>, fallback: string): string {
  const first = Object.values(errors)[0];
  return first ?? fallback;
}

export class DexieTripRepository implements TripRepository {
  constructor(private readonly db: SmartSplitBillsDB) {}

  async getById(id: EntityId): Promise<Trip | undefined> {
    return this.db.trips.get(id);
  }

  async listAll(): Promise<readonly Trip[]> {
    const trips = await this.db.trips.toArray();
    return [...trips].sort((a, b) => {
      const aDate = a.startDate ?? '';
      const bDate = b.startDate ?? '';
      if (aDate !== bDate) {
        return bDate.localeCompare(aDate);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  async create(input: TripInput): Promise<Trip> {
    const validation = validateTripInput(input);
    if (!validation.ok) {
      throw new RepositoryValidationError(
        firstErrorMessage(validation.errors, 'Invalid trip details.'),
        validation.errors,
      );
    }

    const timestamp = nowUtcIso();
    const trip: Trip = {
      id: generateEntityId(),
      name: validation.value.name,
      description: validation.value.description,
      currencyCode: validation.value.currencyCode,
      currencyExponent: validation.value.currencyExponent,
      startDate: validation.value.startDate,
      endDate: validation.value.endDate,
      createdAt: timestamp,
      updatedAt: timestamp,
      archivedAt: null,
    };

    await this.db.transaction('rw', this.db.trips, async () => {
      await this.db.trips.add(trip);
    });
    return trip;
  }

  async update(id: EntityId, input: TripInput): Promise<Trip> {
    const validation = validateTripInput(input);
    if (!validation.ok) {
      throw new RepositoryValidationError(
        firstErrorMessage(validation.errors, 'Invalid trip details.'),
        validation.errors,
      );
    }

    return this.db.transaction('rw', this.db.trips, async () => {
      const existing = await this.db.trips.get(id);
      if (!existing) {
        throw new RepositoryValidationError('Trip not found.');
      }
      const updated: Trip = {
        ...existing,
        name: validation.value.name,
        description: validation.value.description,
        currencyCode: validation.value.currencyCode,
        currencyExponent: validation.value.currencyExponent,
        startDate: validation.value.startDate,
        endDate: validation.value.endDate,
        updatedAt: nowUtcIso(),
      };
      await this.db.trips.put(updated);
      return updated;
    });
  }
}

export class DexieFriendRepository implements FriendRepository {
  constructor(private readonly db: SmartSplitBillsDB) {}

  async getById(id: EntityId): Promise<Friend | undefined> {
    return this.db.friends.get(id);
  }

  async listAll(options: FriendListOptions = {}): Promise<readonly Friend[]> {
    const includeArchived = options.includeArchived ?? true;
    const all = await this.db.friends.toArray();
    const filtered = includeArchived ? all : all.filter((friend) => friend.archivedAt === null);
    return [...filtered].sort((a, b) => {
      const nameCompare = a.displayName.localeCompare(b.displayName, undefined, {
        sensitivity: 'base',
      });
      if (nameCompare !== 0) return nameCompare;
      return a.createdAt.localeCompare(b.createdAt);
    });
  }

  async listAllTripLinks(): Promise<readonly TripFriend[]> {
    return this.db.tripFriends.toArray();
  }

  async listByTrip(
    tripId: EntityId,
    options: FriendListOptions = {},
  ): Promise<readonly FriendWithLink[]> {
    const includeArchived = options.includeArchived ?? true;
    const links = await this.db.tripFriends.where('tripId').equals(tripId).toArray();
    if (links.length === 0) return [];

    const friendIds = links.map((link) => link.friendId);
    const friends = await this.db.friends.bulkGet(friendIds);
    const friendMap = new Map<EntityId, Friend>();
    for (const friend of friends) {
      if (friend) {
        friendMap.set(friend.id, friend);
      }
    }

    const joined: FriendWithLink[] = [];
    for (const link of links) {
      const friend = friendMap.get(link.friendId);
      if (!friend) continue;
      if (!includeArchived && friend.archivedAt !== null) continue;
      joined.push({ friend, link });
    }

    return joined.sort((a, b) => {
      const nameCompare = a.friend.displayName.localeCompare(b.friend.displayName, undefined, {
        sensitivity: 'base',
      });
      if (nameCompare !== 0) return nameCompare;
      return a.friend.createdAt.localeCompare(b.friend.createdAt);
    });
  }

  async listTripsForFriend(friendId: EntityId): Promise<readonly Trip[]> {
    const links = await this.db.tripFriends.where('friendId').equals(friendId).toArray();
    if (links.length === 0) return [];
    const trips = await this.db.trips.bulkGet(links.map((link) => link.tripId));
    return trips.filter((trip): trip is Trip => trip !== undefined);
  }

  async create(input: FriendInput): Promise<Friend> {
    const validation = validateFriendInput(input);
    if (!validation.ok) {
      throw new RepositoryValidationError(
        firstErrorMessage(validation.errors, 'Invalid friend details.'),
        validation.errors,
      );
    }

    const timestamp = nowUtcIso();
    const friend: Friend = {
      id: generateEntityId(),
      displayName: validation.value.displayName,
      paymentHandle: validation.value.paymentHandle,
      createdAt: timestamp,
      updatedAt: timestamp,
      archivedAt: null,
    };

    await this.db.transaction('rw', this.db.friends, async () => {
      await this.db.friends.add(friend);
    });
    return friend;
  }

  async update(id: EntityId, input: FriendInput): Promise<Friend> {
    const validation = validateFriendInput(input);
    if (!validation.ok) {
      throw new RepositoryValidationError(
        firstErrorMessage(validation.errors, 'Invalid friend details.'),
        validation.errors,
      );
    }

    return this.db.transaction('rw', this.db.friends, async () => {
      const existing = await this.db.friends.get(id);
      if (!existing) {
        throw new RepositoryValidationError('Friend not found.');
      }
      const updated: Friend = {
        ...existing,
        displayName: validation.value.displayName,
        paymentHandle: validation.value.paymentHandle,
        updatedAt: nowUtcIso(),
      };
      await this.db.friends.put(updated);
      return updated;
    });
  }

  async archive(id: EntityId): Promise<Friend> {
    return this.db.transaction('rw', this.db.friends, async () => {
      const existing = await this.db.friends.get(id);
      if (!existing) {
        throw new RepositoryValidationError('Friend not found.');
      }
      if (existing.archivedAt !== null) {
        return existing;
      }
      const timestamp = nowUtcIso();
      const archived: Friend = {
        ...existing,
        archivedAt: timestamp,
        updatedAt: timestamp,
      };
      await this.db.friends.put(archived);
      return archived;
    });
  }

  async restore(id: EntityId): Promise<Friend> {
    return this.db.transaction('rw', this.db.friends, async () => {
      const existing = await this.db.friends.get(id);
      if (!existing) {
        throw new RepositoryValidationError('Friend not found.');
      }
      if (existing.archivedAt === null) {
        return existing;
      }
      const restored: Friend = {
        ...existing,
        archivedAt: null,
        updatedAt: nowUtcIso(),
      };
      await this.db.friends.put(restored);
      return restored;
    });
  }

  async addToTrip(tripId: EntityId, friendId: EntityId): Promise<TripFriend> {
    return this.db.transaction(
      'rw',
      this.db.trips,
      this.db.friends,
      this.db.tripFriends,
      async () => {
        const trip = await this.db.trips.get(tripId);
        if (!trip) {
          throw new RepositoryValidationError('Trip not found.');
        }

        const friend = await this.db.friends.get(friendId);
        if (!friend) {
          throw new RepositoryValidationError('Friend not found.');
        }
        if (friend.archivedAt !== null) {
          throw new RepositoryValidationError(
            'Archived friends cannot be added to new trips. Restore the friend first.',
          );
        }

        const existingLink = await this.db.tripFriends
          .where('[tripId+friendId]')
          .equals([tripId, friendId])
          .first();
        if (existingLink) {
          throw new RepositoryValidationError('This friend is already part of the trip.');
        }

        const timestamp = nowUtcIso();
        const link: TripFriend = {
          id: generateEntityId(),
          tripId,
          friendId,
          createdAt: timestamp,
          updatedAt: timestamp,
          archivedAt: null,
        };
        await this.db.tripFriends.add(link);
        return link;
      },
    );
  }

  async createAndAddToTrip(tripId: EntityId, input: FriendInput): Promise<FriendWithLink> {
    const validation = validateFriendInput(input);
    if (!validation.ok) {
      throw new RepositoryValidationError(
        firstErrorMessage(validation.errors, 'Invalid friend details.'),
        validation.errors,
      );
    }

    return this.db.transaction(
      'rw',
      this.db.trips,
      this.db.friends,
      this.db.tripFriends,
      async () => {
        const trip = await this.db.trips.get(tripId);
        if (!trip) {
          throw new RepositoryValidationError('Trip not found.');
        }

        const timestamp = nowUtcIso();
        const friend: Friend = {
          id: generateEntityId(),
          displayName: validation.value.displayName,
          paymentHandle: validation.value.paymentHandle,
          createdAt: timestamp,
          updatedAt: timestamp,
          archivedAt: null,
        };
        const link: TripFriend = {
          id: generateEntityId(),
          tripId,
          friendId: friend.id,
          createdAt: timestamp,
          updatedAt: timestamp,
          archivedAt: null,
        };
        await this.db.friends.add(friend);
        await this.db.tripFriends.add(link);
        return { friend, link };
      },
    );
  }
}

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

    const [trips, friends, tripFriends, categories, expenses, expenseParticipants, settlements] =
      await Promise.all([
        this.db.trips.count(),
        this.db.friends.count(),
        this.db.tripFriends.count(),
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
        tripFriends,
        categories,
        expenses,
        expenseParticipants,
        settlements,
      },
    };
  }
}
