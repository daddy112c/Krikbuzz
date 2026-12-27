import mongoose from 'mongoose';

const commentarySchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
        },
        ballId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Ball',
            required: true,
        },
        sequence: {
            type: Number,
            required: true,
            min: 1,
        },
        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1200,
        },
        provider: {
            type: String,
            required: true,
            default: 'fallback',
            maxlength: 60,
        },
        status: {
            type: String,
            enum: ['pending', 'generated', 'fallback', 'failed'],
            default: 'pending',
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
        versionKey: false,
    },
);

commentarySchema.index({ ballId: 1 }, { unique: true });
commentarySchema.index({ matchId: 1, sequence: 1 }, { unique: true });
commentarySchema.index({ matchId: 1, createdAt: -1 });

export const Commentary = mongoose.model('Commentary', commentarySchema);