import mongoose from 'mongoose';

const notificationRecordSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        type: {
            type: String,
            required: true,
            maxlength: 60,
        },
        title: {
            type: String,
            required: true,
            maxlength: 160,
        },
        body: {
            type: String,
            default: '',
            maxlength: 1000,
        },
        data: {
            type: mongoose.Schema.Types.Mixed,
            default: () => ({}),
        },
        readAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
        versionKey: false,
    },
);

notificationRecordSchema.index({ userId: 1, createdAt: -1 });
notificationRecordSchema.index({ userId: 1, readAt: 1 });

export const NotificationRecord = mongoose.model(
    'NotificationRecord',
    notificationRecordSchema,
);