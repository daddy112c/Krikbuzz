import { ChatMessage } from '../../models/ChatMessage.js';
import { ChatReport } from '../../models/ChatReport.js';
import { UserBlock } from '../../models/UserBlock.js';
import { getRedisClient, isRedisReady } from '../../redis/redisClient.js';
import { AppError } from '../../utils/AppError.js';
import { findMatchOrThrow } from '../../utils/matchLookup.js';
import { emitMatchEvent } from '../../websocket/io.js';
import { moderateChatMessage } from '../ai/aiService.js';

const RATE_WINDOW_MS = 10_000;
const RATE_MAX_MESSAGES = 5;
const localRateBuckets = new Map();

/**
 * Enforces 5 messages per 10 seconds per user.
 * Uses Redis sorted set sliding window when Redis is connected; falls back to in-memory map locally.
 */
export async function enforceChatRateLimit(userId) {
    const key = `krikbuzz:chat:rl:${userId}`;
    const now = Date.now();

    if (isRedisReady()) {
        try {
            const redis = getRedisClient();
            const cutoff = now - RATE_WINDOW_MS;
            await redis.zRemRangeByScore(key, 0, cutoff);
            const count = await redis.zCard(key);
            if (count >= RATE_MAX_MESSAGES) {
                throw new AppError(
                    429,
                    'Rate limit exceeded: maximum 5 messages every 10 seconds.',
                    'CHAT_RATE_LIMITED',
                );
            }
            await redis.zAdd(key, { score: now, value: `${now}:${Math.random()}` });
            await redis.pExpire(key, RATE_WINDOW_MS + 1000);
            return;
        } catch (err) {
            if (err instanceof AppError) throw err;
        }
    }

    const timestamps = (localRateBuckets.get(String(userId)) || []).filter(
        (ts) => now - ts < RATE_WINDOW_MS,
    );
    if (timestamps.length >= RATE_MAX_MESSAGES) {
        throw new AppError(
            429,
            'Rate limit exceeded: maximum 5 messages every 10 seconds.',
            'CHAT_RATE_LIMITED',
        );
    }
    timestamps.push(now);
    localRateBuckets.set(String(userId), timestamps);
}

export function resetLocalChatRateLimits() {
    localRateBuckets.clear();
}

export async function getChatHistory(matchId, { limit = 60, viewerId } = {}) {
    await findMatchOrThrow(matchId);
    const safeLimit = Math.min(150, Math.max(1, Number(limit) || 60));

    let blockedIds = [];
    if (viewerId) {
        const blocks = await UserBlock.find({ blockerId: viewerId }).select('blockedUserId').lean();
        blockedIds = blocks.map((b) => b.blockedUserId);
    }

    const filter = {
        matchId,
        moderationStatus: { $ne: 'removed' },
        ...(blockedIds.length ? { userId: { $nin: blockedIds } } : {}),
    };

    const messages = await ChatMessage.find(filter)
        .sort({ createdAt: -1 })
        .limit(safeLimit)
        .lean();

    return messages.reverse().map((m) => ({
        id: String(m._id),
        matchId: m.matchId,
        userId: String(m.userId),
        username: m.username,
        avatar: m.avatar || m.username.slice(0, 2).toUpperCase(),
        text: m.text,
        moderationStatus: m.moderationStatus,
        createdAt: m.createdAt,
    }));
}

export async function postChatMessage({ matchId, user, text }) {
    await findMatchOrThrow(matchId);

    const cleaned = String(text || '').trim();
    if (!cleaned || cleaned.length > 500) {
        throw new AppError(
            400,
            'Message text must be between 1 and 500 characters.',
            'INVALID_CHAT_TEXT',
        );
    }

    await enforceChatRateLimit(user._id);

    const moderation = await moderateChatMessage(cleaned);
    if (!moderation.allowed) {
        throw new AppError(
            422,
            moderation.reason || 'Message blocked by moderation.',
            'CHAT_MODERATION_BLOCKED',
        );
    }

    const doc = await ChatMessage.create({
        matchId,
        userId: user._id,
        username: user.username || user.name,
        avatar: user.avatar || (user.name || 'F').slice(0, 2).toUpperCase(),
        text: cleaned,
        moderationStatus: 'approved',
    });

    const payload = {
        id: String(doc._id),
        matchId: doc.matchId,
        userId: String(doc.userId),
        username: doc.username,
        avatar: doc.avatar,
        text: doc.text,
        moderationStatus: doc.moderationStatus,
        createdAt: doc.createdAt,
    };

    await emitMatchEvent(matchId, 'chat:new', payload);
    return payload;
}

export async function reportChatMessage({ messageId, reporterId, reason }) {
    const msg = await ChatMessage.findById(messageId);
    if (!msg) {
        throw new AppError(404, 'Chat message not found.', 'CHAT_MESSAGE_NOT_FOUND');
    }

    const report = await ChatReport.create({
        messageId: msg._id,
        matchId: msg.matchId,
        reporterId,
        reason: String(reason || 'Inappropriate content').slice(0, 300),
    });

    await ChatMessage.updateOne({ _id: msg._id }, { $set: { moderationStatus: 'flagged' } });
    return report;
}

export async function blockUser({ blockerId, blockedUserId }) {
    if (String(blockerId) === String(blockedUserId)) {
        throw new AppError(400, 'You cannot block yourself.', 'CANNOT_BLOCK_SELF');
    }
    await UserBlock.findOneAndUpdate(
        { blockerId, blockedUserId },
        { $setOnInsert: { blockerId, blockedUserId } },
        { upsert: true },
    );
    return { blocked: true };
}
