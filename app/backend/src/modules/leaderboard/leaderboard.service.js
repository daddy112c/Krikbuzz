import { Prediction } from '../../models/Prediction.js';
import { User } from '../../models/User.js';
import { findMatchOrThrow } from '../../utils/matchLookup.js';

function getWindowStart(period) {
    const now = Date.now();
    if (period === 'weekly') return new Date(now - 7 * 24 * 60 * 60 * 1000);
    if (period === 'monthly') return new Date(now - 30 * 24 * 60 * 60 * 1000);
    return null;
}

export async function getMatchLeaderboard(matchId) {
    await findMatchOrThrow(matchId);

    const rows = await Prediction.aggregate([
        { $match: { matchId, status: 'scored' } },
        {
            $group: {
                _id: '$userId',
                points: { $sum: '$points' },
                totalPredictions: { $sum: 1 },
                correctPredictions: {
                    $sum: { $cond: [{ $eq: ['$points', 10] }, 1, 0] },
                },
                closePredictions: {
                    $sum: { $cond: [{ $eq: ['$points', 3] }, 1, 0] },
                },
                earliestAchievedAt: { $min: '$scoredAt' },
            },
        },
        {
            $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'user',
            },
        },
        { $unwind: '$user' },
        {
            $project: {
                userId: '$_id',
                name: '$user.name',
                username: '$user.username',
                avatar: '$user.avatar',
                points: 1,
                totalPredictions: 1,
                correctPredictions: 1,
                closePredictions: 1,
                earliestAchievedAt: 1,
            },
        },
        { $sort: { points: -1, correctPredictions: -1, earliestAchievedAt: 1 } },
        { $limit: 50 },
    ]);

    return rows.map((row, idx) => ({
        rank: idx + 1,
        userId: String(row.userId),
        name: row.name,
        username: row.username,
        avatar: row.avatar || row.name.slice(0, 2).toUpperCase(),
        points: row.points,
        totalPoints: row.points,
        totalPredictions: row.totalPredictions,
        correctPredictions: row.correctPredictions,
        closePredictions: row.closePredictions,
        accuracy: row.totalPredictions
            ? Math.round(((row.correctPredictions + row.closePredictions * 0.5) / row.totalPredictions) * 100)
            : 0,
    }));
}

export async function getGlobalLeaderboard({ period = 'global', limit = 50 } = {}) {
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    const since = getWindowStart(period);

    if (since) {
        const rows = await Prediction.aggregate([
            { $match: { status: 'scored', scoredAt: { $gte: since } } },
            {
                $group: {
                    _id: '$userId',
                    points: { $sum: '$points' },
                    totalPredictions: { $sum: 1 },
                    correctPredictions: {
                        $sum: { $cond: [{ $eq: ['$points', 10] }, 1, 0] },
                    },
                    closePredictions: {
                        $sum: { $cond: [{ $eq: ['$points', 3] }, 1, 0] },
                    },
                    earliestAchievedAt: { $min: '$scoredAt' },
                },
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user',
                },
            },
            { $unwind: '$user' },
            {
                $project: {
                    userId: '$_id',
                    name: '$user.name',
                    username: '$user.username',
                    avatar: '$user.avatar',
                    points: 1,
                    totalPredictions: 1,
                    correctPredictions: 1,
                    closePredictions: 1,
                    earliestAchievedAt: 1,
                },
            },
            { $sort: { points: -1, correctPredictions: -1, earliestAchievedAt: 1 } },
            { $limit: safeLimit },
        ]);

        if (rows.length > 0) {
            return rows.map((row, idx) => ({
                rank: idx + 1,
                userId: String(row.userId),
                name: row.name,
                username: row.username,
                avatar: row.avatar || row.name.slice(0, 2).toUpperCase(),
                points: row.points,
                totalPoints: row.points,
                totalPredictions: row.totalPredictions,
                correctPredictions: row.correctPredictions,
                accuracy: row.totalPredictions
                    ? Math.round((row.correctPredictions / row.totalPredictions) * 100)
                    : 0,
            }));
        }
    }

    const users = await User.find({ totalPoints: { $gt: 0 } })
        .select('name username avatar totalPoints correctPredictions updatedAt')
        .sort({ totalPoints: -1, correctPredictions: -1, updatedAt: 1 })
        .limit(safeLimit)
        .lean();

    return users.map((user, idx) => ({
        rank: idx + 1,
        userId: String(user._id),
        name: user.name,
        username: user.username,
        avatar: user.avatar || user.name.slice(0, 2).toUpperCase(),
        points: user.totalPoints,
        totalPoints: user.totalPoints,
        correctPredictions: user.correctPredictions,
        totalPredictions: Math.max(user.correctPredictions, Math.ceil(user.totalPoints / 7)),
        accuracy: user.totalPoints
            ? Math.min(100, Math.round((user.correctPredictions / Math.max(1, Math.ceil(user.totalPoints / 7))) * 100))
            : 0,
    }));
}
