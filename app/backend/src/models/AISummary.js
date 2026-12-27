import mongoose from 'mongoose';

const aiSummarySchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
        },
        inningsId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Innings',
            default: null,
        },
        kind: {
            type: String,
            enum: ['innings', 'match'],
            required: true,
        },
        summary: {
            type: String,
            default: '',
            maxlength: 4000,
        },
        highlights: {
            type: [String],
            default: [],
        },
        provider: {
            type: String,
            default: 'fallback',
            maxlength: 60,
        },
        status: {
            type: String,
            enum: ['generated', 'fallback', 'failed'],
            default: 'fallback',
        },
        sourceLastSequence: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

aiSummarySchema.index(
    { matchId: 1, inningsId: 1, kind: 1 },
    { unique: true },
);

export const AISummary = mongoose.model('AISummary', aiSummarySchema);