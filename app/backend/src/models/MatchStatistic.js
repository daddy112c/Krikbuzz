import mongoose from 'mongoose';

const matchStatisticSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
        },
        inningsNumber: {
            type: Number,
            required: true,
            enum: [1, 2],
        },
        dotBalls: { type: Number, default: 0, min: 0 },
        fours: { type: Number, default: 0, min: 0 },
        sixes: { type: Number, default: 0, min: 0 },
        wickets: { type: Number, default: 0, min: 0 },
        extras: { type: Number, default: 0, min: 0 },
        currentRunRate: { type: Number, default: 0, min: 0 },
        lastUpdatedSeq: { type: Number, default: 0, min: 0 },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

matchStatisticSchema.index(
    { matchId: 1, inningsNumber: 1 },
    { unique: true },
);

export const MatchStatistic = mongoose.model(
    'MatchStatistic',
    matchStatisticSchema,
);