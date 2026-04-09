import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { v4 as uuidv4 } from 'uuid';
import { cardsApi } from '../api/cardsApi';
import type { Card, ColumnId } from '../types';

export function useCards(boardId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['cards', boardId];

  const { data: cards = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => cardsApi.fetchCards(boardId),
    enabled: !!boardId,
  });

  const createCard = useMutation({
    mutationFn: (vars: { columnId: ColumnId; title: string; description?: string; assignee?: string; dueDate?: string }) =>
      cardsApi.createCard({ ...vars, boardId, clientMutationId: uuidv4() }),
    onSuccess: (newCard) => {
      queryClient.setQueryData<Card[]>(queryKey, (old = []) => {
        if (old.find((c) => c._id === newCard._id)) return old;
        return [...old, newCard];
      });
    },
  });

  const updateCard = useMutation({
    mutationFn: (vars: { id: string; title?: string; description?: string; assignee?: string; dueDate?: string }) => {
      const { id, ...data } = vars;
      return cardsApi.updateCard(id, { ...data, clientMutationId: uuidv4() });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<Card[]>(queryKey, (old = []) =>
        old.map((c) => (c._id === updated._id ? updated : c))
      );
    },
  });

  const deleteCard = useMutation({
    mutationFn: (id: string) => cardsApi.deleteCard(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<Card[]>(queryKey);
      queryClient.setQueryData<Card[]>(queryKey, (old = []) => old.filter((c) => c._id !== id));
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
    },
  });

  const moveCard = useMutation({
    mutationFn: (vars: { id: string; columnId: ColumnId; position: number; clientMutationId: string }) => {
      const { id, ...data } = vars;
      return cardsApi.moveCard(id, data);
    },
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<Card[]>(queryKey);
      queryClient.setQueryData<Card[]>(queryKey, (old = []) =>
        old.map((c) =>
          c._id === vars.id ? { ...c, columnId: vars.columnId, position: vars.position } : c
        )
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  return { cards, isLoading, createCard, updateCard, deleteCard, moveCard };
}
