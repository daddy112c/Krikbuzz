import { Prediction } from '../../models/Prediction.js';
import { User } from '../../models/User.js';
import { AppError } from '../../utils/AppError.js';
import { presentUser } from '../../utils/userPresenter.js';

async function calculateRank(user) {
    const achievedAt = user.pointsAchievedAt || user.createdAt;

    const higherRankedUsers = await User.countDocuments({
        $or: [
            { totalPoints: { $gt: user.totalPoints } },
            {
                totalPoints: user.totalPoints,
                correctPredictions: { $gt: user.correctPredictions },
            },
            {
                totalPoints: user.totalPoints,
                correctPredictions: user.correctPredictions,
                pointsAchievedAt: { $ne: null, $lt: achievedAt },
            },
        ],
    });

    return higherRankedUsers + 1;
}

export async function getOwnProfile(userId) {
    const user = await User.findById(userId);

    if (!user) {
        throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    }

    const [rank, predictionHistory] = await Promise.all([
        calculateRank(user),
        Prediction.find({ userId })
            .sort({ createdAt: -1 })
            .limit(20)
            .lean(),
    ]);

    return {
        user: presentUser(user),
        rank,
        predictionHistory: predictionHistory.map((prediction) => ({
            id: prediction._id.toString(),
            matchId: prediction.matchId,
            innings: prediction.innings,
            over: prediction.over,
            bucket: prediction.bucket,
            actualBucket: prediction.actualBucket,
            points: prediction.points,
            status: prediction.status,
            createdAt: prediction.createdAt,
            scoredAt: prediction.scoredAt,
        })),
    };
}

export async function updateOwnProfile(userId, updates) {
    const allowedUpdates = {};

    for (const field of ['name', 'username', 'avatar']) {
        if (Object.hasOwn(updates, field)) {
            allowedUpdates[field] = updates[field];
        }
    }

    if (allowedUpdates.username) {
        const existing = await User.findOne({
            username: allowedUpdates.username,
            _id: { $ne: userId },
        }).lean();

        if (existing) {
            throw new AppError(
                409,
                'This username is already in use.',
                'USERNAME_ALREADY_EXISTS',
            );
        }
    }

    const user = await User.findByIdAndUpdate(
        userId,
        { $set: allowedUpdates },
        {
            new: true,
            runValidators: true,
        },
    );

    if (!user) {
        throw new AppError(404, 'User not found.', 'USER_NOT_FOUND');
    }

    return presentUser(user);
}