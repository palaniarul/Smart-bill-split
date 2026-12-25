import type { ReactNode } from 'react';
import { createDatabase } from '../data/database/schema';
import {
  DexieDatabaseHealthRepository,
  DexieFriendRepository,
  DexieTripRepository,
} from '../data/repositories/dexieRepositories';
import { AppShell } from './AppShell';
import { ErrorBoundary } from './ErrorBoundary';

const defaultDb = createDatabase();
const defaultHealthRepo = new DexieDatabaseHealthRepository(defaultDb);
const defaultTripRepo = new DexieTripRepository(defaultDb);
const defaultFriendRepo = new DexieFriendRepository(defaultDb);

export function App(): ReactNode {
  return (
    <ErrorBoundary>
      <AppShell
        loadHealthSnapshot={() => defaultHealthRepo.getHealthSnapshot()}
        tripRepository={defaultTripRepo}
        friendRepository={defaultFriendRepo}
      />
    </ErrorBoundary>
  );
}
