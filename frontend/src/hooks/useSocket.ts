import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import type { Card } from '../types';

export function useSocket(boardId: string, token: string | null) {
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);
  // Track the last clientMutationId sent by this client to skip echoed events
  const localMutationIds = useRef<Set<string>>(new Set());

  // Expose a way for mutations to register their clientMutationId
  const registerMutationId = (id: string) => {
    localMutationIds.current.add(id);
    // Clean up after 5s
    setTimeout(() => localMutationIds.current.delete(id), 5000);
  };

  useEffect(() => {
    if (!boardId || !token) return;

    const socket = io(import.meta.env.VITE_API_URL ?? 'http://localhost:3001', {
      auth: { token },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('board:join', { boardId });
    });

    const queryKey = ['cards', boardId];

    socket.on('card:created', ({ card, clientMutationId }: { card: Card; clientMutationId?: string }) => {
      if (clientMutationId && localMutationIds.current.has(clientMutationId)) return;
      queryClient.setQueryData<Card[]>(queryKey, (old = []) => {
        if (old.find((c) => c._id === card._id)) return old;
        return [...old, card];
      });
    });

    socket.on('card:updated', ({ card, clientMutationId }: { card: Card; clientMutationId?: string }) => {
      if (clientMutationId && localMutationIds.current.has(clientMutationId)) return;
      queryClient.setQueryData<Card[]>(queryKey, (old = []) =>
        old.map((c) => (c._id === card._id ? card : c))
      );
    });

    socket.on('card:deleted', ({ id, clientMutationId }: { id: string; clientMutationId?: string }) => {
      if (clientMutationId && localMutationIds.current.has(clientMutationId)) return;
      queryClient.setQueryData<Card[]>(queryKey, (old = []) => old.filter((c) => c._id !== id));
    });

    socket.on('card:moved', ({ _id, columnId, position, clientMutationId }: { _id: string; columnId: string; position: number; clientMutationId?: string }) => {
      if (clientMutationId && localMutationIds.current.has(clientMutationId)) return;
      queryClient.setQueryData<Card[]>(queryKey, (old = []) =>
        old.map((c) => (c._id === _id ? { ...c, columnId: columnId as Card['columnId'], position } : c))
      );
    });

    return () => {
      socket.emit('board:leave', { boardId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [boardId, token, queryClient]);

  return { registerMutationId };
}
