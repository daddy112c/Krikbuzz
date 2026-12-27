import mongoose from 'mongoose';

const adminAuditLogSchema = new mongoose.Schema(
    {
        adminId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        action: {
            type: String,
            required: true,
            maxlength: 100,
        },
        targetType: {
            type: String,
            required: true,
            maxlength: 60,
        },
        targetId: {
            type: String,
            default: '',
            maxlength: 120,
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: () => ({}),
        },
        ipAddress: {
            type: String,
            default: '',
            maxlength: 100,
        },
        userAgent: {
            type: String,
            default: '',
            maxlength: 500,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
        versionKey: false,
    },
);

adminAuditLogSchema.index({ adminId: 1, createdAt: -1 });
adminAuditLogSchema.index({ action: 1, createdAt: -1 });
adminAuditLogSchema.index(
    { createdAt: 1 },
    { expireAfterSeconds: 60 * 60 * 24 * 365 },
);

export const AdminAuditLog = mongoose.model(
    'AdminAuditLog',
    adminAuditLogSchema,
);