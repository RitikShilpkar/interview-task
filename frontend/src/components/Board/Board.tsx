import { useQueryClient } from '@tanstack/react-query';
import { DragDropContext } from '@hello-pangea/dnd';
import { useAuth } from '../../context/AuthContext';
import { useCards } from '../../hooks/useCards';
import { useSocket } from '../../hooks/useSocket';
import { useDragEnd } from '../../hooks/useDragEnd';
import { Column } from '../Column/Column';
import { ThemeToggle } from '../UI/ThemeToggle';
import { Spinner } from '../UI/Spinner';
import { COLUMN_IDS, COLUMN_LABELS, type ColumnId } from '../../types';

interface Props {
  boardId: string;
}

export function Board({ boardId }: Props) {
  const { role, user, logout, token } = useAuth();
  const queryClient = useQueryClient();
  const { cards, isLoading, createCard, updateCard, deleteCard, moveCard } = useCards(boardId);

  useSocket(boardId, token);

  const handleDragEnd = useDragEnd(cards, queryClient, moveCard, boardId);

  if (isLoading) return <Spinner />;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Navbar */}
      <header className="flex items-center justify-between px-6 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <h1 className="text-lg font-bold text-gray-900 dark:text-white">Kanban Board</h1>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {user?.email} · <span className="capitalize font-medium">{role}</span>
          </span>
          <ThemeToggle />
          <button
            onClick={logout}
            className="text-xs text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400 transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Board */}
      <main className="flex-1 overflow-x-auto p-6">
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex gap-4 items-start min-w-max">
            {COLUMN_IDS.map((colId: ColumnId) => {
              const colCards = cards
                .filter((c) => c.columnId === colId)
                .sort((a, b) => a.position - b.position);

              return (
                <Column
                  key={colId}
                  columnId={colId}
                  label={COLUMN_LABELS[colId]}
                  cards={colCards}
                  onAddCard={(data) => createCard.mutate(data)}
                  onUpdateCard={(id, data) => updateCard.mutate({ id, ...data })}
                  onDeleteCard={(id) => deleteCard.mutate(id)}
                />
              );
            })}
          </div>
        </DragDropContext>
      </main>
    </div>
  );
}
