import jwt from 'jsonwebtoken';
import logger from '../utils/logger.js';

/**
 * Classroom Socket.IO namespace handler.
 * Events:
 *   Client → Server: room:join, room:leave, chat:message, hand:raise,
 *                    webrtc:offer, webrtc:answer, webrtc:ice, focus:update, popup:respond
 *   Server → Client: room:user-joined, room:user-left, chat:message,
 *                    hand:raised, webrtc:offer, webrtc:answer, webrtc:ice,
 *                    engagement:popup, question:activated, class:started, class:ended
 */
export const registerClassroomSocket = (io) => {
    // Authenticate socket connections via JWT query param
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token || socket.handshake.query?.token;
        if (!token) return next(new Error('Authentication required'));
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.id;
            next();
        } catch {
            next(new Error('Invalid token'));
        }
    });

    io.on('connection', (socket) => {
        logger.debug(`Socket connected: ${socket.id} (user: ${socket.userId})`);

        // ── Join a classroom room ──────────────────────────────────────────────
        socket.on('room:join', ({ classId, userName }) => {
            socket.join(classId);
            socket.currentRoom = classId;
            socket.to(classId).emit('room:user-joined', {
                userId: socket.userId,
                userName,
                socketId: socket.id,
            });
            logger.debug(`User ${socket.userId} joined room ${classId}`);
        });

        // ── Leave a classroom room ─────────────────────────────────────────────
        socket.on('room:leave', ({ classId }) => {
            socket.leave(classId);
            socket.to(classId).emit('room:user-left', { userId: socket.userId, socketId: socket.id });
        });

        // ── Chat message ──────────────────────────────────────────────────────
        socket.on('chat:message', ({ classId, message, userName }) => {
            io.to(classId).emit('chat:message', {
                userId: socket.userId,
                userName,
                message,
                timestamp: new Date().toISOString(),
            });
        });

        // ── Raise hand ────────────────────────────────────────────────────────
        socket.on('hand:raise', ({ classId, userName }) => {
            socket.to(classId).emit('hand:raised', { userId: socket.userId, userName });
        });

        // ── WebRTC signalling ─────────────────────────────────────────────────
        socket.on('webrtc:offer', ({ targetSocketId, offer }) => {
            io.to(targetSocketId).emit('webrtc:offer', { fromSocketId: socket.id, offer });
        });

        socket.on('webrtc:answer', ({ targetSocketId, answer }) => {
            io.to(targetSocketId).emit('webrtc:answer', { fromSocketId: socket.id, answer });
        });

        socket.on('webrtc:ice', ({ targetSocketId, candidate }) => {
            io.to(targetSocketId).emit('webrtc:ice', { fromSocketId: socket.id, candidate });
        });

        // ── Focus tracking ────────────────────────────────────────────────────
        socket.on('focus:update', ({ classId, isFocused }) => {
            // Persist asynchronously (fire-and-forget)
            import('../config/prisma.js').then(({ default: prisma }) => {
                prisma.focusLog
                    .create({ data: { userId: socket.userId, classId, isFocused } })
                    .catch((e) => logger.error(`focusLog error: ${e.message}`));
            });
        });

        // ── Popup response ────────────────────────────────────────────────────
        socket.on('popup:respond', ({ classId, popupId }) => {
            import('../config/prisma.js').then(({ default: prisma }) => {
                prisma.popupLog
                    .update({
                        where: { id: popupId },
                        data: { responded: true, respondedAt: new Date() },
                    })
                    .catch((e) => logger.error(`popupLog update error: ${e.message}`));
            });
        });

        // ── Disconnect ────────────────────────────────────────────────────────
        socket.on('disconnect', () => {
            if (socket.currentRoom) {
                socket.to(socket.currentRoom).emit('room:user-left', {
                    userId: socket.userId,
                    socketId: socket.id,
                });
            }
            logger.debug(`Socket disconnected: ${socket.id}`);
        });
    });
};
