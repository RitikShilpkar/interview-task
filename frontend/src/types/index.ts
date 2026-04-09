export type Role = 'viewer' | 'editor';

export type ColumnId = 'todo' | 'inprogress' | 'done';

export interface Card {
  _id: string;
  boardId: string;
  columnId: ColumnId;
  position: number;
  title: string;
  description: string;
  assignee: string;
  dueDate: string | null;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Board {
  _id: string;
  name: string;
  ownerId: string;
}

export interface AuthUser {
  sub: string;
  email: string;
  role: Role;
}

export const COLUMN_LABELS: Record<ColumnId, string> = {
  todo: 'To Do',
  inprogress: 'In Progress',
  done: 'Done',
};

export const COLUMN_IDS: ColumnId[] = ['todo', 'inprogress', 'done'];
