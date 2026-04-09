import axios from 'axios';
import type { Card, ColumnId } from '../types';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? '' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const cardsApi = {
  fetchCards: (boardId: string) =>
    api.get<Card[]>(`/cards?boardId=${boardId}`).then((r) => r.data),

  createCard: (data: {
    boardId: string;
    columnId: ColumnId;
    title: string;
    description?: string;
    assignee?: string;
    dueDate?: string;
    clientMutationId?: string;
  }) => api.post<Card>('/cards', data).then((r) => r.data),

  updateCard: (
    id: string,
    data: { title?: string; description?: string; assignee?: string; dueDate?: string; clientMutationId?: string }
  ) => api.put<Card>(`/cards/${id}`, data).then((r) => r.data),

  deleteCard: (id: string) => api.delete(`/cards/${id}`).then((r) => r.data),

  moveCard: (id: string, data: { columnId: ColumnId; position: number; clientMutationId?: string }) =>
    api.patch<Card>(`/cards/${id}/move`, data).then((r) => r.data),
};

export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ access_token: string; role: string; email: string }>('/auth/login', { email, password }).then((r) => r.data),

  register: (email: string, password: string, role: 'viewer' | 'editor') =>
    api.post('/auth/register', { email, password, role }).then((r) => r.data),
};
