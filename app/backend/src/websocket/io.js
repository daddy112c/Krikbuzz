import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { Ball } from '../models/Ball.js';
import { Commentary } from '../models/Commentary.js';
import { publishEvent, subscribeEvent } from '../redis/redisClient.js';
import { formatBallOutcome } from '../modules/cricket/scoringEngine.js';

const CHANNEL_PREFIX = 'krikbuzz:match:';
const BROADCAST_CHANNEL = 'krikbuzz:broadcast';
const INSTANCE_ID = `inst_${Math.random().toString(36).slice(2, 10)}`;

let io;
let unsubscribeBroadcast;

// Tracks active match listeners per socket for race-safe replay buffering
const pendingBuffers = new Map();

function matchRoom(matchId) {
    return `match:${matchId}`;
}

/**
 * Formats a persisted Ball document (with optional populated refs & commentary)
 * into a compact wire payload for both REST and Socket.IO.
 */
export function formatBallPayload(ball, commentaryText = '', extras = {}) {
    const batsmanName =
        ball.batsman?.name || ball.batsmanName || extras.batsmanName || 'Batter';
    const bowlerName =
        ball.bowler?.name || ball.bowlerName || extras.bowlerName || 'Bowler';
    const nonStrikerName =
        ball.nonStriker?.name || ball.nonStrikerName || extras.nonStrikerName || '';

    return {
        id: String(ball._id || ball.id || ''),
        matchId: ball.matchId,
        inningsId: String(ball.inningsId || ''),
        inningsNumber: extras.inningsNumber ?? ball.inningsNumber ?? 1,
        seq: ball.seq,
        over: ball.over,
        overNumber: ball.over + 1,
        ball: ball.ball,
        label: `${ball.over}.${ball.ball}`,
        batsmanId: String(ball.batsman?._id || ball.batsman || ''),
        batsmanName,
        nonStrikerName,
        bowlerId: String(ball.bowler?._id || ball.bowler || ''),
        bowlerName,
        batterRuns: ball.batterRuns,
        extras: ball.extras,
        extraType: ball.extraType,
        totalRuns: ball.totalRuns,
        isLegal: ball.isLegal,
        isWicket: ball.isWicket,
        wicketType: ball.wicketType,
        outcome: formatBallOutcome(ball),
        deliveryType: ball.deliveryType || 'standard',
        totalRunsAfter: ball.totalRunsAfter,
        wicketsAfter: ball.wicketsAfter,
        legalBallsAfter: ball.legalBallsAfter,
        commentary: commentaryText || ball.commentary || '',
        createdAt: ball.createdAt || new Date().toISOString(),
    };
}

/**
 * Delivers an event directly to local Socket.IO room members, handling replay buffers cleanly.
 */
function deliverLocal(matchId, eventName, payload) {
    if (!io) return;

    const room = matchRoom(matchId);
    if (eventName === 'ball:new' && typeof payload?.seq === 'number') {
        for (const [socketId, state] of pendingBuffers.entries()) {
            if (state.matchId === matchId && state.buffering) {
                state.buffer.push(payload);
            }
        }
    }

    io.to(room).emit(eventName, payload);
}

/**
 * Publishes a match event through Redis Pub/Sub (or local bus fallback when Redis is absent).
 * Every backend instance receives the event and emits to its connected Socket.IO room clients.
 */
export async function emitMatchEvent(matchId, eventName, payload) {
    const envelope = {
        matchId,
        eventName,
        payload,
        sourceInstance: INSTANCE_ID,
        sentAt: Date.now(),
    };

    const transport = await publishEvent(BROADCAST_CHANNEL, envelope);
    if (transport === 'redis') {
        // When Redis is active, subscriber callback handles delivery across all instances.
        return;
    }
    // Local bus subscriber already runs deliverLocal via subscribeEvent below.
}

export async function emitGlobalEvent(eventName, payload) {
    if (!io) return;
    io.emit(eventName, payload);
}

export async function createSocketServer(httpServer) {
    const allowedOrigins = env.webUrl.split(',').map((origin) => origin.trim());

    io = new Server(httpServer, {
        cors: {
            origin: allowedOrigins,
            credentials: true,
        },
        serveClient: false,
        pingInterval: 20000,
        pingTimeout: 20000,
    });

    unsubscribeBroadcast = await subscribeEvent(BROADCAST_CHANNEL, (envelope) => {
        if (!envelope?.matchId || !envelope?.eventName) return;
        deliverLocal(envelope.matchId, envelope.eventName, envelope.payload);
    });

    io.on('connection', (socket) => {
        socket.emit('connection:ready', {
            socketId: socket.id,
            instanceId: INSTANCE_ID,
            connectedAt: new Date().toISOString(),
        });

        /**
         * Race-safe match subscription & lossless replay:
         * 1. Start buffering live deliveries BEFORE querying MongoDB.
         * 2. Fetch persisted balls with seq > lastSeq in strictly ascending order.
         * 3. Emit missed balls in order, deduplicating against buffered live deliveries.
         * 4. Flush any buffered live balls with seq > highestSentSeq, then transition to live mode.
         */
        socket.on('match:join', async (input = {}, ack) => {
            try {
                const matchId = String(input.matchId || input || '').trim();
                if (!matchId) {
                    if (typeof ack === 'function') {
                        ack({ ok: false, error: 'matchId is required.' });
                    }
                    return;
                }

                const lastSeq = Math.max(0, Math.floor(Number(input.lastSeq) || 0));

                // Leave previous match room if switching
                const prev = pendingBuffers.get(socket.id);
                if (prev?.matchId && prev.matchId !== matchId) {
                    socket.leave(matchRoom(prev.matchId));
                }

                const bufferState = {
                    matchId,
                    buffering: true,
                    buffer: [],
                };
                pendingBuffers.set(socket.id, bufferState);

                // Query missed balls from MongoDB if client requested replay (or initial sync)
                const shouldReplay = input.lastSeq !== undefined && input.lastSeq !== null;
                let replayedBalls = [];

                if (shouldReplay) {
                    const docs = await Ball.find({
                        matchId,
                        seq: { $gt: lastSeq },
                    })
                        .sort({ seq: 1 })
                        .limit(500)
                        .populate('batsman', 'name shortName')
                        .populate('nonStriker', 'name shortName')
                        .populate('bowler', 'name shortName')
                        .lean();

                    const ballIds = docs.map((d) => d._id);
                    const commentaryDocs = ballIds.length
                        ? await Commentary.find({ ballId: { $in: ballIds } }).lean()
                        : [];
                    const commentaryMap = new Map(
                        commentaryDocs.map((c) => [String(c.ballId), c.text]),
                    );

                    replayedBalls = docs.map((doc) =>
                        formatBallPayload(doc, commentaryMap.get(String(doc._id)) || ''),
                    );
                }

                // Join room while still holding buffer lock so zero live balls slip through
                socket.join(matchRoom(matchId));

                const sentSeqs = new Set();
                let highestSentSeq = lastSeq;

                for (const ball of replayedBalls) {
                    if (!sentSeqs.has(ball.seq) && ball.seq > lastSeq) {
                        sentSeqs.add(ball.seq);
                        highestSentSeq = Math.max(highestSentSeq, ball.seq);
                        socket.emit('ball:new', { ...ball, replayed: true });
                    }
                }

                // Flush buffered live events that arrived during DB query
                const bufferedSorted = [...bufferState.buffer].sort((a, b) => a.seq - b.seq);
                for (const liveBall of bufferedSorted) {
                    if (!sentSeqs.has(liveBall.seq) && liveBall.seq > highestSentSeq) {
                        sentSeqs.add(liveBall.seq);
                        highestSentSeq = liveBall.seq;
                        socket.emit('ball:new', liveBall);
                    }
                }

                bufferState.buffering = false;
                bufferState.buffer = [];

                socket.emit('match:synced', {
                    matchId,
                    replayedCount: sentSeqs.size,
                    lastSeq: highestSentSeq,
                    timestamp: new Date().toISOString(),
                });

                if (typeof ack === 'function') {
                    ack({
                        ok: true,
                        matchId,
                        replayedCount: sentSeqs.size,
                        lastSeq: highestSentSeq,
                    });
                }
            } catch (error) {
                logger.warn('match:join failed.', {
                    socketId: socket.id,
                    message: error.message,
                });
                const state = pendingBuffers.get(socket.id);
                if (state) {
                    state.buffering = false;
                    state.buffer = [];
                }
                if (typeof ack === 'function') {
                    ack({ ok: false, error: 'Unable to subscribe to match.' });
                }
            }
        });

        socket.on('match:leave', (input = {}) => {
            const matchId = String(input.matchId || input || '').trim();
            if (matchId) {
                socket.leave(matchRoom(matchId));
            }
            const state = pendingBuffers.get(socket.id);
            if (state && (!matchId || state.matchId === matchId)) {
                pendingBuffers.delete(socket.id);
            }
        });

        socket.on('disconnect', () => {
            pendingBuffers.delete(socket.id);
        });

        socket.on('error', (error) => {
            logger.warn('Socket connection error.', {
                socketId: socket.id,
                message: error.message,
            });
        });
    });

    return io;
}

export async function closeSocketServer() {
    if (typeof unsubscribeBroadcast === 'function') {
        await unsubscribeBroadcast();
        unsubscribeBroadcast = undefined;
    }
    if (io) {
        await new Promise((resolve) => io.close(() => resolve()));
        io = undefined;
    }
    pendingBuffers.clear();
}

export function getIo() {
    if (!io) {
        throw new Error('Socket.IO has not been initialized.');
    }
    return io;
}

export function getActiveConnectionCount() {
    return io?.engine?.clientsCount ?? 0;
}

export { CHANNEL_PREFIX };
