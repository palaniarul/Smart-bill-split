import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../src/app/AppShell';
import { ErrorBoundary } from '../../src/app/ErrorBoundary';
import { resolveHashRoute } from '../../src/app/routes';
import type { DatabaseHealthSnapshot } from '../../src/data/repositories/interfaces';

const mockSnapshot: DatabaseHealthSnapshot = {
  databaseName: 'smart-split-bills-db',
  schemaVersion: 1,
  counts: {
    trips: 0,
    friends: 0,
    categories: 8,
    expenses: 0,
    expenseParticipants: 0,
    settlements: 0,
  },
};

function BrokenChild(): ReactNode {
  throw new Error('Synthetic render crash');
}

describe('M1 AppShell, navigation, 404, and ErrorBoundary', () => {
  it('resolves known routes and flags unknown hashes as not_found', () => {
    expect(resolveHashRoute('').kind).toBe('matched');
    expect(resolveHashRoute('#/backup')).toMatchObject({
      kind: 'matched',
      route: { key: 'backup' },
    });
    expect(resolveHashRoute('#/unknown')).toMatchObject({
      kind: 'not_found',
      rawHash: '#/unknown',
    });
  });

  it('renders local storage disclaimer and live database health snapshot', async () => {
    const loader = vi.fn(async () => mockSnapshot);
    render(<AppShell loadHealthSnapshot={loader} initialHash="#/trips" />);

    expect(screen.getByRole('note')).toHaveTextContent(/do not automatically synchronize/i);
    expect(await screen.findByText('v1')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('navigates between foundation routes cleanly', async () => {
    render(<AppShell loadHealthSnapshot={async () => mockSnapshot} initialHash="#/trips" />);
    await screen.findByText('v1');

    const backupButtons = screen.getAllByRole('button', { name: /backup/i });
    const firstBackupBtn = backupButtons[0];
    if (!firstBackupBtn) {
      throw new Error('Expected Backup navigation button');
    }
    fireEvent.click(firstBackupBtn);

    expect(screen.getByRole('heading', { level: 2, name: /backup & restore/i })).toBeVisible();
    expect(screen.getByText(/scheduled for m6/i)).toBeVisible();
  });

  it('shows not-found view for unknown hash and recovers to Trips', async () => {
    render(<AppShell loadHealthSnapshot={async () => mockSnapshot} initialHash="#/nope" />);

    expect(screen.getByRole('heading', { level: 2, name: /page not found/i })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: /go to trips/i }));
    expect(await screen.findByText('v1')).toBeInTheDocument();
  });

  it('displays database error cleanly when IndexedDB fails to open', async () => {
    render(
      <AppShell
        loadHealthSnapshot={async () => {
          throw new Error('IndexedDB blocked');
        }}
        initialHash="#/trips"
      />,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('IndexedDB blocked');
  });

  it('catches unexpected render errors in ErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Synthetic render crash');
    expect(screen.getByText(/have not been deleted/i)).toBeVisible();
    spy.mockRestore();
  });
});
