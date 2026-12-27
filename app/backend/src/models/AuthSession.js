import mongoose from 'mongoose';

const authSessionSchema = new mongoose.Schema(
    {
        _id: {
            type: String,
            required: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        tokenHash: {
            type: String,
            required: true,
            select: false,
        },
        userAgent: {
            type: String,
            default: '',
            maxlength: 500,
        },
        ipAddress: {
            type: String,
            default: '',
            maxlength: 100,
        },
        expiresAt: {
            type: Date,
            required: true,
        },
        revokedAt: {
            type: Date,
            default: null,
        },
        lastUsedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

authSessionSchema.index({ tokenHash: 1 }, { unique: true });
authSessionSchema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });
authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AuthSession = mongoose.model('AuthSession', authSessionSchema);