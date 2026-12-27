import mongoose from 'mongoose';

const extrasSchema = new mongoose.Schema(
    {
        total: { type: Number, default: 0, min: 0 },
        wides: { type: Number, default: 0, min: 0 },
        noBalls: { type: Number, default: 0, min: 0 },
        byes: { type: Number, default: 0, min: 0 },
        legByes: { type: Number, default: 0, min: 0 },
    },
    { _id: false },
);

const inningsSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            index: true,
        },
        inningsNumber: {
            type: Number,
            required: true,
            enum: [1, 2],
        },
        battingTeam: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            required: true,
        },
        bowlingTeam: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            required: true,
        },
        totalRuns: {
            type: Number,
            default: 0,
            min: 0,
        },
        wickets: {
            type: Number,
            default: 0,
            min: 0,
            max: 10,
        },
        legalBalls: {
            type: Number,
            default: 0,
            min: 0,
        },
        extras: {
            type: extrasSchema,
            default: () => ({}),
        },
        status: {
            type: String,
            enum: ['not-started', 'in-progress', 'completed'],
            default: 'not-started',
        },
        striker: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            default: null,
        },
        nonStriker: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            default: null,
        },
        currentBowler: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            default: null,
        },
        target: {
            type: Number,
            default: null,
            min: 1,
        },
        startedAt: {
            type: Date,
            default: null,
        },
        completedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

inningsSchema.index(
    { matchId: 1, inningsNumber: 1 },
    { unique: true },
);
inningsSchema.index({ matchId: 1, status: 1 });

export const Innings = mongoose.model('Innings', inningsSchema);