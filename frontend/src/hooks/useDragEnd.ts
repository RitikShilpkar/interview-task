import { useCallback } from 'react';
import type { DropResult } from '@hello-pangea/dnd';
import type { QueryClient, UseMutationResult } from '@tanstack/react-query';
import { v4 as uuidv4 } from 'uuid';
import type { Card, ColumnId } from '../types';

interface MoveVars {
  id: string;
  columnId: ColumnId;
  position: number;
  clientMutationId: string;
}

export function useDragEnd(
  cards: Card[],
  queryClient: QueryClient,
  moveCard: UseMutationResult<Card, Error, MoveVars>,
  boardId: string
) {
  return useCallback(
    (result: DropResult) => {
      const { source, destination, draggableId } = result;

      // No-op: dropped outside a droppable or same position
      if (!destination) return;
      if (source.droppableId === destination.droppableId && source.index === destination.index) return;

      const columnCards = cards
        .filter((c) => c.columnId === (destination.droppableId as ColumnId))
        .sort((a, b) => a.position - b.position);

      // Remove the dragged card from destination list if it was already there
      const filtered = columnCards.filter((c) => c._id !== draggableId);

      const before = filtered[destination.index - 1];
      const after = filtered[destination.index];

      let newPosition: number;
      if (!before && !after) {
        newPosition = 1000;
      } else if (!before) {
        newPosition = after.position - 500;
      } else if (!after) {
        newPosition = before.position + 1000;
      } else {
        newPosition = (before.position + after.position) / 2;
      }

      const clientMutationId = uuidv4();

      moveCard.mutate({
        id: draggableId,
        columnId: destination.droppableId as ColumnId,
        position: newPosition,
        clientMutationId,
      });
    },
    [cards, queryClient, moveCard, boardId]
  );
}
