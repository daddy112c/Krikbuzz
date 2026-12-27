import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
        },
        inningsId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Innings',
            required: true,
        },
        seq: {
            type: Number,
            required: true,
            min: 1,
        },
        over: {
            type: Number,
            required: true,
            min: 0,
        },
        ball: {
            type: Number,
            required: true,
            min: 1,
        },
        batsman: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            required: true,
        },
        nonStriker: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            default: null,
        },
        bowler: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            required: true,
        },
        batterRuns: {
            type: Number,
            default: 0,
            min: 0,
        },
        extras: {
            type: Number,
            default: 0,
            min: 0,
        },
        extraType: {
            type: String,
            enum: ['none', 'wide', 'no-ball', 'bye', 'leg-bye'],
            default: 'none',
        },
        totalRuns: {
            type: Number,
            required: true,
            min: 0,
        },
        isLegal: {
            type: Boolean,
            default: true,
        },
        isWicket: {
            type: Boolean,
            default: false,
        },
        wicketType: {
            type: String,
            enum: [
                'none',
                'bowled',
                'caught',
                'caught-and-bowled',
                'lbw',
                'run-out',
                'stumped',
                'hit-wicket',
                'other',
            ],
            default: 'none',
        },
        wicketPlayer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            default: null,
        },
        deliveryType: {
            type: String,
            default: 'standard',
            maxlength: 80,
        },
        totalRunsAfter: {
            type: Number,
            required: true,
            min: 0,
        },
        wicketsAfter: {
            type: Number,
            required: true,
            min: 0,
            max: 10,
        },
        legalBallsAfter: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
        versionKey: false,
    },
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, inningsId: 1, over: 1, seq: 1 });
ballSchema.index({ inningsId: 1, createdAt: 1 });

export const Ball = mongoose.model('Ball', ballSchema);