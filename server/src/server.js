import 'dotenv/config';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app.js';
import { registerClassroomSocket } from './sockets/classroom.socket.js';
import logger from './utils/logger.js';

const PORT = process.env.PORT || 5000;

// ── HTTP Server ──────────────────────────────────────────────────────────────
const httpServer = http.createServer(app);

// ── Socket.IO ────────────────────────────────────────────────────────────────
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
});

// Attach io to app so routes can access it if needed
app.set('io', io);

// Register socket namespaces / handlers
registerClassroomSocket(io);

// ── Start ────────────────────────────────────────────────────────────────────
httpServer.listen(PORT, () => {
  logger.info(`🚀  Server running on http://localhost:${PORT} [${process.env.NODE_ENV}]`);
});

// ── Graceful Shutdown ────────────────────────────────────────────────────────
const shutdown = (signal) => {
  logger.info(`${signal} received — shutting down gracefully`);
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export { io };
