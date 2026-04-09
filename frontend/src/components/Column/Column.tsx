import { memo, useState } from 'react';
import { Droppable } from '@hello-pangea/dnd';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef } from 'react';
import type { Card, ColumnId } from '../../types';
import { CardItem } from '../Card/CardItem';
import { CardModal } from '../Card/CardModal';
import { useAuth } from '../../context/AuthContext';

const VIRTUALIZE_THRESHOLD = 50;

interface Props {
  columnId: ColumnId;
  label: string;
  cards: Card[];
  onAddCard: (data: { title: string; description: string; assignee: string; dueDate: string; columnId: ColumnId }) => void;
  onUpdateCard: (id: string, data: { title: string; description: string; assignee: string; dueDate: string }) => void;
  onDeleteCard: (id: string) => void;
}

export const Column = memo(function Column({ columnId, label, cards, onAddCard, onUpdateCard, onDeleteCard }: Props) {
  const { role } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: cards.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 110,
    overscan: 5,
  });

  const useVirtualList = cards.length > VIRTUALIZE_THRESHOLD;

  const columnColors: Record<ColumnId, string> = {
    todo: 'bg-gray-100 dark:bg-gray-800',
    inprogress: 'bg-blue-50 dark:bg-blue-950/30',
    done: 'bg-green-50 dark:bg-green-950/30',
  };

  const headerColors: Record<ColumnId, string> = {
    todo: 'text-gray-600 dark:text-gray-400',
    inprogress: 'text-blue-600 dark:text-blue-400',
    done: 'text-green-600 dark:text-green-400',
  };

  return (
    <div className={`flex flex-col rounded-2xl ${columnColors[columnId]} p-3 w-72 shrink-0`}>
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <h2 className={`text-sm font-semibold ${headerColors[columnId]}`}>{label}</h2>
          <span className="rounded-full bg-white dark:bg-gray-700 px-2 py-0.5 text-xs font-medium text-gray-500 dark:text-gray-400">
            {cards.length}
          </span>
        </div>
        {role === 'editor' && (
          <button
            onClick={() => setShowModal(true)}
            className="rounded-lg p-1 text-gray-400 hover:text-blue-500 hover:bg-white dark:hover:bg-gray-700 transition-colors"
            aria-label={`Add card to ${label}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        )}
      </div>

      <Droppable droppableId={columnId}>
        {(provided, snapshot) => (
          <div
            ref={(el) => {
              provided.innerRef(el);
              (parentRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
            }}
            {...provided.droppableProps}
            className={`flex flex-col gap-2 min-h-16 rounded-xl transition-colors overflow-y-auto max-h-[calc(100vh-200px)] ${
              snapshot.isDraggingOver ? 'bg-blue-100/50 dark:bg-blue-900/20' : ''
            }`}
          >
            {useVirtualList && !snapshot.isDraggingOver ? (
              <div style={{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }}>
                {virtualizer.getVirtualItems().map((vItem) => {
                  const card = cards[vItem.index];
                  return (
                    <div
                      key={card._id}
                      style={{ position: 'absolute', top: 0, left: 0, width: '100%', transform: `translateY(${vItem.start}px)` }}
                    >
                      <CardItem card={card} index={vItem.index} onUpdate={onUpdateCard} onDelete={onDeleteCard} />
                    </div>
                  );
                })}
              </div>
            ) : (
              cards.map((card, index) => (
                <CardItem key={card._id} card={card} index={index} onUpdate={onUpdateCard} onDelete={onDeleteCard} />
              ))
            )}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      {showModal && (
        <CardModal
          defaultColumnId={columnId}
          onClose={() => setShowModal(false)}
          onSubmit={onAddCard}
        />
      )}
    </div>
  );
});
