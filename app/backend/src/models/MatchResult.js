import mongoose from 'mongoose';

const matchResultSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
        },
        winnerTeam: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            default: null,
        },
        resultText: {
            type: String,
            required: true,
            maxlength: 300,
        },
        margin: {
            type: String,
            default: '',
            maxlength: 100,
        },
        playerOfMatch: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Player',
            default: null,
        },
        completedAt: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

matchResultSchema.index({ matchId: 1 }, { unique: true });

export const MatchResult = mongoose.model('MatchResult', matchResultSchema);