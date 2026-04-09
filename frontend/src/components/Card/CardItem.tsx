import { memo, useState } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import type { Card } from '../../types';
import { CardModal } from './CardModal';
import { useAuth } from '../../context/AuthContext';

interface Props {
  card: Card;
  index: number;
  onUpdate: (id: string, data: { title: string; description: string; assignee: string; dueDate: string }) => void;
  onDelete: (id: string) => void;
}

function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function isOverdue(iso: string | null) {
  if (!iso) return false;
  return new Date(iso) < new Date();
}

export const CardItem = memo(function CardItem({ card, index, onUpdate, onDelete }: Props) {
  const { role } = useAuth();
  const [editing, setEditing] = useState(false);
  const isEditor = role === 'editor';

  return (
    <>
      <Draggable draggableId={card._id} index={index} isDragDisabled={!isEditor}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
            className={`group rounded-xl border bg-white dark:bg-gray-700 p-3 shadow-sm transition-shadow ${
              snapshot.isDragging
                ? 'shadow-lg rotate-1 border-blue-400'
                : 'border-gray-200 dark:border-gray-600 hover:shadow-md'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-gray-900 dark:text-white leading-snug">{card.title}</p>
              {isEditor && (
                <div className="flex shrink-0 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => setEditing(true)}
                    className="rounded p-0.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-gray-600"
                    aria-label="Edit card"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => onDelete(card._id)}
                    className="rounded p-0.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-gray-600"
                    aria-label="Delete card"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {card.description && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{card.description}</p>
            )}

            <div className="mt-2 flex flex-wrap gap-1.5">
              {card.assignee && (
                <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 text-xs text-blue-700 dark:text-blue-300">
                  {card.assignee}
                </span>
              )}
              {card.dueDate && (
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${
                  isOverdue(card.dueDate)
                    ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-600 dark:text-gray-300'
                }`}>
                  {formatDate(card.dueDate)}
                </span>
              )}
            </div>
          </div>
        )}
      </Draggable>

      {editing && (
        <CardModal
          card={card}
          onClose={() => setEditing(false)}
          onSubmit={(data) => onUpdate(card._id, data)}
        />
      )}
    </>
  );
});
