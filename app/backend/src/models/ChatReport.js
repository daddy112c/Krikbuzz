import mongoose from 'mongoose';

const chatReportSchema = new mongoose.Schema(
    {
        messageId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'ChatMessage',
            required: true,
        },
        reporterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        reason: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300,
        },
        status: {
            type: String,
            enum: ['open', 'reviewed', 'dismissed'],
            default: 'open',
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

chatReportSchema.index(
    { messageId: 1, reporterId: 1 },
    { unique: true },
);
chatReportSchema.index({ status: 1, createdAt: -1 });

export const ChatReport = mongoose.model('ChatReport', chatReportSchema);