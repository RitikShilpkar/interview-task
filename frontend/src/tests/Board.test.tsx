import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { Board } from '../components/Board/Board';
import type { AuthUser } from '../types';

// Mock useCards to avoid real API calls
vi.mock('../hooks/useCards', () => ({
  useCards: () => ({
    cards: [],
    isLoading: false,
    createCard: { mutate: vi.fn() },
    updateCard: { mutate: vi.fn() },
    deleteCard: { mutate: vi.fn() },
    moveCard: { mutate: vi.fn() },
  }),
}));

// Mock useSocket
vi.mock('../hooks/useSocket', () => ({ useSocket: () => ({ registerMutationId: vi.fn() }) }));

function makeAuthValue(role: 'viewer' | 'editor') {
  return {
    token: 'fake-token',
    role,
    user: { sub: '1', email: 'test@test.com', role } as AuthUser,
    login: vi.fn(),
    logout: vi.fn(),
  };
}

function renderBoard(role: 'viewer' | 'editor') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <AuthContext.Provider value={makeAuthValue(role)}>
          <Board boardId="board-1" />
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Board role-based rendering', () => {
  it('shows all three columns for viewer', () => {
    renderBoard('viewer');
    expect(screen.getByText('To Do')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('does NOT show add-card buttons for viewer', () => {
    renderBoard('viewer');
    expect(screen.queryAllByLabelText(/Add card to/i)).toHaveLength(0);
  });

  it('shows add-card buttons for editor', () => {
    renderBoard('editor');
    expect(screen.getAllByLabelText(/Add card to/i)).toHaveLength(3);
  });
});
