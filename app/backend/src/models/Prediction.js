import mongoose from 'mongoose';

export const PREDICTION_BUCKETS = ['0-5', '6-10', '11+'];

const predictionSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        innings: {
            type: Number,
            required: true,
            enum: [1, 2],
        },
        over: {
            type: Number,
            required: true,
            min: 0,
        },
        bucket: {
            type: String,
            enum: PREDICTION_BUCKETS,
            required: true,
        },
        actualBucket: {
            type: String,
            enum: [...PREDICTION_BUCKETS, null],
            default: null,
        },
        points: {
            type: Number,
            default: 0,
            min: 0,
            max: 10,
        },
        status: {
            type: String,
            enum: ['pending', 'scored', 'void'],
            default: 'pending',
        },
        lockedAt: {
            type: Date,
            default: null,
        },
        scoredAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
        versionKey: false,
    },
);

predictionSchema.index(
    { userId: 1, matchId: 1, innings: 1, over: 1 },
    { unique: true },
);
predictionSchema.index({ matchId: 1, innings: 1, over: 1, status: 1 });
predictionSchema.index({ userId: 1, createdAt: -1 });
predictionSchema.index({ matchId: 1, points: -1 });

export const Prediction = mongoose.model('Prediction', predictionSchema);