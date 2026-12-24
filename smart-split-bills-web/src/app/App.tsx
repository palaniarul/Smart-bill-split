import type { ReactNode } from 'react';
import { createDatabase } from '../data/database/schema';
import { DexieDatabaseHealthRepository } from '../data/repositories/dexieRepositories';
import { AppShell } from './AppShell';
import { ErrorBoundary } from './ErrorBoundary';

const defaultDb = createDatabase();
const defaultHealthRepo = new DexieDatabaseHealthRepository(defaultDb);

export function App(): ReactNode {
  return (
    <ErrorBoundary>
      <AppShell loadHealthSnapshot={() => defaultHealthRepo.getHealthSnapshot()} />
    </ErrorBoundary>
  );
}
