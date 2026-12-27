import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            trim: true,
            immutable: true,
            match: /^[a-zA-Z0-9_-]+$/,
            maxlength: 80,
        },
        tournament: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120,
        },
        teamA: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            required: true,
        },
        teamB: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            required: true,
        },
        venue: {
            type: String,
            required: true,
            trim: true,
            maxlength: 160,
        },
        scheduledAt: {
            type: Date,
            required: true,
        },
        status: {
            type: String,
            enum: ['scheduled', 'live', 'completed', 'abandoned'],
            default: 'scheduled',
            index: true,
        },
        currentInnings: {
            type: Number,
            default: 0,
            min: 0,
            max: 2,
        },
        battingTeam: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            default: null,
        },
        bowlingTeam: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            default: null,
        },
        result: {
            type: String,
            default: '',
            maxlength: 300,
        },
        startedAt: {
            type: Date,
            default: null,
        },
        completedAt: {
            type: Date,
            default: null,
        },
        nextBallSeq: {
            type: Number,
            default: 1,
            min: 1,
            select: false,
        },
        isDemoMatch: {
            type: Boolean,
            default: false,
            index: true,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

matchSchema.index({ matchId: 1 }, { unique: true });
matchSchema.index({ status: 1, scheduledAt: 1 });
matchSchema.index({ tournament: 1, scheduledAt: -1 });
matchSchema.index({ isDemoMatch: 1, status: 1, scheduledAt: 1 });

matchSchema.pre('validate', function validateTeams(next) {
    if (this.teamA && this.teamB && this.teamA.equals(this.teamB)) {
        this.invalidate('teamB', 'A match requires two different teams.');
    }

    next();
});

export const Match = mongoose.model('Match', matchSchema);