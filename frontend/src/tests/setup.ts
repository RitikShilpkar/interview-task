import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock socket.io-client so tests don't try to open real connections
vi.mock('socket.io-client', () => ({
  io: vi.fn(() => ({
    on: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
  })),
}));
