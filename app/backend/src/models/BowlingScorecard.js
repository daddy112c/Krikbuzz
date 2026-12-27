import mongoose from 'mongoose';

const bowlingScorecardSchema = new mongoose.Schema(
    {
        matchId: { type: String, required: true },
        inningsId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Innings',
            required: true,
        },
        playerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            required: true,
        },
        teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            required: true,
        },
        legalBalls: { type: Number, default: 0, min: 0 },
        runsConceded: { type: Number, default: 0, min: 0 },
        wickets: { type: Number, default: 0, min: 0 },
        maidens: { type: Number, default: 0, min: 0 },
        wides: { type: Number, default: 0, min: 0 },
        noBalls: { type: Number, default: 0, min: 0 },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

bowlingScorecardSchema.index(
    { inningsId: 1, playerId: 1 },
    { unique: true },
);
bowlingScorecardSchema.index({ matchId: 1, inningsId: 1 });

export const BowlingScorecard = mongoose.model(
    'BowlingScorecard',
    bowlingScorecardSchema,
);