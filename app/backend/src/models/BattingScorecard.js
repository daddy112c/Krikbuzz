import mongoose from 'mongoose';

const battingScorecardSchema = new mongoose.Schema(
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
        battingPosition: { type: Number, min: 1, max: 11, default: null },
        hasBatted: { type: Boolean, default: false },
        runs: { type: Number, default: 0, min: 0 },
        balls: { type: Number, default: 0, min: 0 },
        fours: { type: Number, default: 0, min: 0 },
        sixes: { type: Number, default: 0, min: 0 },
        isOut: { type: Boolean, default: false },
        dismissal: { type: String, default: '', maxlength: 250 },
        isStriker: { type: Boolean, default: false },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

battingScorecardSchema.index(
    { inningsId: 1, playerId: 1 },
    { unique: true },
);
battingScorecardSchema.index({ matchId: 1, inningsId: 1, battingPosition: 1 });

export const BattingScorecard = mongoose.model(
    'BattingScorecard',
    battingScorecardSchema,
);