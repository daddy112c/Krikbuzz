import { Prediction, PREDICTION_BUCKETS } from '../../models/Prediction.js';
import { Innings } from '../../models/Innings.js';
import { AppError } from '../../utils/AppError.js';
import { findMatchOrThrow } from '../../utils/matchLookup.js';
import { emitMatchEvent } from '../../websocket/io.js';

export async function createPrediction({ matchId, userId, innings, over, bucket }) {
    const match = await findMatchOrThrow(matchId);

    if (!PREDICTION_BUCKETS.includes(bucket)) {
        throw new AppError(
            400,
            `Invalid prediction bucket. Choose one of: ${PREDICTION_BUCKETS.join(', ')}.`,
            'INVALID_BUCKET',
        );
    }

    const inningsNum = Number(innings);
    const overNum = Number(over);

    if (!Number.isInteger(inningsNum) || ![1, 2].includes(inningsNum)) {
        throw new AppError(400, 'innings must be 1 or 2.', 'INVALID_INNINGS');
    }
    if (!Number.isInteger(overNum) || overNum < 1) {
        throw new AppError(400, 'over must be a positive integer (1-indexed).', 'INVALID_OVER');
    }

    if (match.status === 'completed' || match.status === 'abandoned') {
        throw new AppError(409, 'Predictions are closed for this match.', 'MATCH_CLOSED');
    }

    const innDoc = await Innings.findOne({ matchId: match.matchId, inningsNumber: inningsNum }).lean();
    if (innDoc) {
        if (innDoc.status === 'completed') {
            throw new AppError(409, `Innings ${inningsNum} has already completed.`, 'INNINGS_COMPLETED');
        }
        // An over is locked the moment its first legal delivery is bowled:
        // e.g. if legalBalls === 0, over 1 is OPEN; if legalBalls >= 1, over 1 is LOCKED.
        const currentOverInProgress = Math.floor(innDoc.legalBalls / 6) + 1;
        if (overNum < currentOverInProgress) {
            throw new AppError(409, `Over ${overNum} has already finished; predictions are locked.`, 'OVER_LOCKED');
        }
        if (overNum === currentOverInProgress && innDoc.legalBalls % 6 > 0) {
            throw new AppError(409, `Over ${overNum} has already started; predictions are locked.`, 'OVER_LOCKED');
        }
    }

    try {
        const prediction = await Prediction.create({
            matchId: match.matchId,
            userId,
            innings: inningsNum,
            over: overNum,
            bucket,
            status: 'pending',
        });

        await emitMatchEvent(match.matchId, 'prediction:new', {
            matchId: match.matchId,
            innings: inningsNum,
            over: overNum,
            bucket,
            predictionId: String(prediction._id),
        });

        return prediction;
    } catch (error) {
        if (error?.code === 11000) {
            throw new AppError(
                409,
                `You already submitted a prediction for innings ${inningsNum}, over ${overNum}.`,
                'DUPLICATE_PREDICTION',
            );
        }
        throw error;
    }
}

export async function getMyPredictions(matchId, userId) {
    await findMatchOrThrow(matchId);
    return Prediction.find({ matchId, userId })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
}

export async function getMatchPredictions(matchId) {
    await findMatchOrThrow(matchId);
    const docs = await Prediction.find({ matchId })
        .populate('userId', 'name username avatar')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

    // Summary distribution by bucket for upcoming over
    const distribution = { '0-5': 0, '6-10': 0, '11+': 0 };
    for (const p of docs) {
        if (p.status === 'pending' && distribution[p.bucket] !== undefined) {
            distribution[p.bucket] += 1;
        }
    }

    return {
        predictions: docs.map((p) => ({
            id: String(p._id),
            matchId: p.matchId,
            userId: String(p.userId?._id || p.userId),
            username: p.userId?.username || p.userId?.name || 'Fan',
            avatar: p.userId?.avatar || '',
            innings: p.innings,
            over: p.over,
            bucket: p.bucket,
            actualBucket: p.actualBucket,
            points: p.points,
            status: p.status,
            createdAt: p.createdAt,
            scoredAt: p.scoredAt,
        })),
        distribution,
    };
}
