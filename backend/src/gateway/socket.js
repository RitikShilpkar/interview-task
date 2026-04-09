const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
      methods: ['GET', 'POST'],
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    // Client sends { boardId } to join a room
    socket.on('board:join', ({ boardId }) => {
      socket.join(boardId);
    });

    socket.on('board:leave', ({ boardId }) => {
      socket.leave(boardId);
    });

    socket.on('disconnect', () => {});
  });

  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.IO not initialized');
  return io;
}

// Broadcast a card event to all clients in the board room except the sender (if clientMutationId present)
function emitCardEvent(boardId, event, payload) {
  getIO().to(boardId).emit(event, payload);
}

module.exports = { initSocket, getIO, emitCardEvent };
