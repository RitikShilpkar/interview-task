import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { DropResult } from '@hello-pangea/dnd';
import { useDragEnd } from '../hooks/useDragEnd';
import type { Card } from '../types';

function makeCard(overrides: Partial<Card>): Card {
  return {
    _id: 'card-1',
    boardId: 'board-1',
    columnId: 'todo',
    position: 1000,
    title: 'Test',
    description: '',
    assignee: '',
    dueDate: null,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

const mockMutate = vi.fn();
const mockMoveCard = { mutate: mockMutate } as any;
const mockQueryClient = {} as any;

const cards: Card[] = [
  makeCard({ _id: 'card-1', columnId: 'todo', position: 1000 }),
  makeCard({ _id: 'card-2', columnId: 'todo', position: 2000 }),
  makeCard({ _id: 'card-3', columnId: 'inprogress', position: 1000 }),
];

beforeEach(() => mockMutate.mockClear());

describe('useDragEnd', () => {
  it('does nothing on no-op drop (no destination)', () => {
    const { result } = renderHook(() => useDragEnd(cards, mockQueryClient, mockMoveCard, 'board-1'));
    const dropResult = { source: { droppableId: 'todo', index: 0 }, destination: null, draggableId: 'card-1' } as DropResult;
    result.current(dropResult);
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('does nothing when dropped at same position', () => {
    const { result } = renderHook(() => useDragEnd(cards, mockQueryClient, mockMoveCard, 'board-1'));
    const dropResult = {
      source: { droppableId: 'todo', index: 0 },
      destination: { droppableId: 'todo', index: 0 },
      draggableId: 'card-1',
    } as DropResult;
    result.current(dropResult);
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('calls moveCard.mutate when dropped in a different column', () => {
    const { result } = renderHook(() => useDragEnd(cards, mockQueryClient, mockMoveCard, 'board-1'));
    const dropResult = {
      source: { droppableId: 'todo', index: 0 },
      destination: { droppableId: 'inprogress', index: 1 },
      draggableId: 'card-1',
    } as DropResult;
    result.current(dropResult);
    expect(mockMutate).toHaveBeenCalledOnce();
    const call = mockMutate.mock.calls[0][0];
    expect(call.id).toBe('card-1');
    expect(call.columnId).toBe('inprogress');
    expect(typeof call.position).toBe('number');
    expect(typeof call.clientMutationId).toBe('string');
  });

  it('calls moveCard.mutate when reordered within same column', () => {
    const { result } = renderHook(() => useDragEnd(cards, mockQueryClient, mockMoveCard, 'board-1'));
    const dropResult = {
      source: { droppableId: 'todo', index: 0 },
      destination: { droppableId: 'todo', index: 1 },
      draggableId: 'card-1',
    } as DropResult;
    result.current(dropResult);
    expect(mockMutate).toHaveBeenCalledOnce();
    expect(mockMutate.mock.calls[0][0].columnId).toBe('todo');
  });

  it('computes position between neighbours', () => {
    const twoCards: Card[] = [
      makeCard({ _id: 'card-a', columnId: 'done', position: 1000 }),
      makeCard({ _id: 'card-b', columnId: 'done', position: 3000 }),
    ];
    const { result } = renderHook(() => useDragEnd(twoCards, mockQueryClient, mockMoveCard, 'board-1'));
    const dropResult = {
      source: { droppableId: 'todo', index: 0 },
      destination: { droppableId: 'done', index: 1 },
      draggableId: 'card-1',
    } as DropResult;
    result.current(dropResult);
    const pos = mockMutate.mock.calls[0][0].position;
    expect(pos).toBeGreaterThan(1000);
    expect(pos).toBeLessThan(3000);
  });
});
