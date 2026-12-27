import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 80,
        },
        username: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            minlength: 3,
            maxlength: 30,
            match: /^[a-z0-9_]+$/,
        },
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 254,
        },
        passwordHash: {
            type: String,
            required: true,
            select: false,
        },
        avatar: {
            type: String,
            default: '',
            maxlength: 500,
        },
        role: {
            type: String,
            enum: ['fan', 'admin'],
            default: 'fan',
            immutable: true,
        },
        totalPoints: {
            type: Number,
            default: 0,
            min: 0,
        },
        correctPredictions: {
            type: Number,
            default: 0,
            min: 0,
        },
        scoredPredictions: {
            type: Number,
            default: 0,
            min: 0,
        },
        pointsAchievedAt: {
            type: Date,
            default: null,
        },
        lastLoginAt: {
            type: Date,
            default: null,
        },
        isDemoUser: {
            type: Boolean,
            default: false,
            select: false,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true });
userSchema.index({
    totalPoints: -1,
    correctPredictions: -1,
    pointsAchievedAt: 1,
    createdAt: 1,
});
userSchema.index({ createdAt: -1 });

export const User = mongoose.model('User', userSchema);