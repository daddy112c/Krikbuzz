import mongoose from 'mongoose';

const playerSchema = new mongoose.Schema(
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
            maxlength: 60,
        },
        teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            required: true,
            index: true,
        },
        role: {
            type: String,
            enum: ['batter', 'bowler', 'all-rounder', 'wicketkeeper'],
            required: true,
        },
        battingStyle: {
            type: String,
            enum: ['right-hand', 'left-hand'],
            default: 'right-hand',
        },
        bowlingStyle: {
            type: String,
            default: '',
            maxlength: 80,
        },
        avatar: {
            type: String,
            default: '',
            maxlength: 500,
        },
        battingPosition: {
            type: Number,
            min: 1,
            max: 11,
            default: null,
        },
        isDemoPlayer: {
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

playerSchema.index({ teamId: 1, battingPosition: 1 });
playerSchema.index({ teamId: 1, name: 1 });

export const Player = mongoose.model('Player', playerSchema);