import { User } from '../../models/User.js';
import { Match } from '../../models/Match.js';
import { Team } from '../../models/Team.js';
import { Ball } from '../../models/Ball.js';
import { Prediction } from '../../models/Prediction.js';
import { ChatMessage } from '../../models/ChatMessage.js';
import { ChatReport } from '../../models/ChatReport.js';
import { AdminAuditLog } from '../../models/AdminAuditLog.js';
import { isDatabaseReady } from '../../database/connectDatabase.js';
import { isRedisReady } from '../../redis/redisClient.js';
import { getActiveConnectionCount } from '../../websocket/io.js';
import { getSimulatorStatus } from '../simulator/simulator.service.js';
import { AppError } from '../../utils/AppError.js';

export async function getDashboardOverview() {
    const [
        totalUsers,
        totalMatches,
        liveMatches,
        totalBalls,
        totalPredictions,
        totalMessages,
        flaggedMessages,
        openReports,
        recentLogs,
        recentFlags,
        teams,
    ] = await Promise.all([
        User.countDocuments(),
        Match.countDocuments(),
        Match.countDocuments({ status: 'live' }),
        Ball.countDocuments(),
        Prediction.countDocuments(),
        ChatMessage.countDocuments(),
        ChatMessage.countDocuments({ moderationStatus: 'flagged' }),
        ChatReport.countDocuments({ status: 'open' }),
        AdminAuditLog.find().populate('adminId', 'name username').sort({ createdAt: -1 }).limit(15).lean(),
        ChatMessage.find({ moderationStatus: { $in: ['flagged', 'removed'] } }).sort({ createdAt: -1 }).limit(20).lean(),
        Team.find().select('name shortName primaryColor badge').lean(),
    ]);

    return {
        stats: {
            totalUsers,
            totalMatches,
            liveMatches,
            totalBalls,
            totalPredictions,
            totalMessages,
            flaggedMessages,
            openReports,
            activeSockets: getActiveConnectionCount(),
        },
        system: {
            mongodb: isDatabaseReady() ? 'connected' : 'unavailable',
            redis: isRedisReady() ? 'connected' : 'fallback (in-memory)',
            simulator: getSimulatorStatus(),
        },
        teams,
        recentLogs,
        flaggedChat: recentFlags,
    };
}

export async function listAdminUsers() {
    return User.find()
        .select('name username email role avatar totalPoints correctPredictions createdAt')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
}

export async function listAdminMatches() {
    return Match.find()
        .populate('teamA', 'name shortName primaryColor badge')
        .populate('teamB', 'name shortName primaryColor badge')
        .sort({ createdAt: -1 })
        .lean();
}

export async function createAdminMatch(payload, adminId) {
    const { matchId, tournament, teamAId, teamBId, venue, scheduledAt } = payload;
    if (!matchId || !tournament || !teamAId || !teamBId || !venue) {
        throw new AppError(400, 'matchId, tournament, teamAId, teamBId, and venue are required.', 'INVALID_MATCH_INPUT');
    }
    if (teamAId === teamBId) {
        throw new AppError(400, 'Teams must be different.', 'SAME_TEAMS');
    }

    const match = await Match.create({
        matchId: String(matchId).trim(),
        tournament: String(tournament).trim(),
        teamA: teamAId,
        teamB: teamBId,
        venue: String(venue).trim(),
        scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(),
        status: 'scheduled',
        isDemoMatch: false,
    });

    await AdminAuditLog.create({
        adminId,
        action: 'match:create',
        targetType: 'match',
        targetId: match.matchId,
    }).catch(() => {});

    return match;
}

export async function updateAdminMatch(matchId, updates, adminId) {
    const allowed = {};
    if (updates.status && ['scheduled', 'live', 'completed', 'abandoned'].includes(updates.status)) {
        allowed.status = updates.status;
    }
    if (updates.venue) allowed.venue = String(updates.venue).trim();
    if (updates.tournament) allowed.tournament = String(updates.tournament).trim();
    if (updates.result !== undefined) allowed.result = String(updates.result).trim();

    const match = await Match.findOneAndUpdate(
        { matchId },
        { $set: allowed },
        { new: true },
    );
    if (!match) {
        throw new AppError(404, 'Match not found.', 'MATCH_NOT_FOUND');
    }

    await AdminAuditLog.create({
        adminId,
        action: 'match:update',
        targetType: 'match',
        targetId: matchId,
        metadata: allowed,
    }).catch(() => {});

    return match;
}

export async function moderateMessageAction(messageId, action, adminId) {
    const status = action === 'approve' ? 'approved' : 'removed';
    const msg = await ChatMessage.findByIdAndUpdate(
        messageId,
        { $set: { moderationStatus: status } },
        { new: true },
    );
    if (!msg) {
        throw new AppError(404, 'Chat message not found.', 'CHAT_MESSAGE_NOT_FOUND');
    }

    await ChatReport.updateMany({ messageId: msg._id }, { $set: { status: 'resolved' } });
    await AdminAuditLog.create({
        adminId,
        action: `chat:${action}`,
        targetType: 'chat_message',
        targetId: String(msg._id),
    }).catch(() => {});

    return msg;
}
