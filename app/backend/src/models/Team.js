import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },
        shortName: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            minlength: 2,
            maxlength: 5,
        },
        logo: {
            type: String,
            default: '',
            maxlength: 500,
        },
        badge: {
            type: String,
            default: '',
            maxlength: 8,
        },
        description: {
            type: String,
            default: '',
            maxlength: 1000,
        },
        primaryColor: {
            type: String,
            default: '#16C784',
            match: /^#[0-9A-Fa-f]{6}$/,
        },
        isDemoTeam: {
            type: Boolean,
            default: false,
            index: true,
        },
    },
    {
        timestamps: { createdAt: true, updatedAt: false },
        versionKey: false,
    },
);

teamSchema.index({ name: 1 }, { unique: true });
teamSchema.index({ shortName: 1 }, { unique: true });

export const Team = mongoose.model('Team', teamSchema);