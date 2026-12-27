import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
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
        username: {
            type: String,
            required: true,
            maxlength: 30,
        },
        avatar: {
            type: String,
            default: '',
            maxlength: 500,
        },
        text: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 500,
        },
        moderationStatus: {
            type: String,
            enum: ['approved', 'flagged', 'removed'],
            default: 'approved',
        },
        moderationReason: {
            type: String,
            default: '',
            maxlength: 300,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
        versionKey: false,
    },
);

chatMessageSchema.index({ matchId: 1, createdAt: -1 });
chatMessageSchema.index({ userId: 1, createdAt: -1 });
chatMessageSchema.index({ moderationStatus: 1, createdAt: -1 });

export const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);