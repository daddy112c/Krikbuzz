

import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AuthSession } from '../../models/AuthSession.js';
import { PasswordResetToken } from '../../models/PasswordResetToken.js';
import { User } from '../../models/User.js';
import { AppError } from '../../utils/AppError.js';
import { presentUser } from '../../utils/userPresenter.js';
import { hashToken } from '../../middleware/authMiddleware.js';
import { sendPasswordResetEmail } from '../../services/mailService.js';

export async function hashPassword(password) {
    return bcrypt.hash(password, env.bcryptRounds);
}

async function issueSession(user, req) {
    const sessionId = randomUUID();

    const token = jwt.sign(
        {
            sub: user._id.toString(),
            sid: sessionId,
            type: 'access',
        },
        env.jwtSecret,
        {
            algorithm: 'HS256',
            expiresIn: env.jwtExpiresIn,
            issuer: 'krikbuzz-live',
            audience: 'krikbuzz-web',
        },
    );

    const decoded = jwt.decode(token);

    if (!decoded?.exp) {
        throw new Error('Unable to determine access-token expiry.');
    }

    await AuthSession.create({
        _id: sessionId,
        userId: user._id,
        tokenHash: hashToken(token),
        userAgent: (req.get('user-agent') || '').slice(0, 500),
        ipAddress: (req.ip || '').slice(0, 100),
        expiresAt: new Date(decoded.exp * 1000),
    });

    return token;
}

async function buildUniqueUsername(email, name) {
    const baseSource = (email.split('@')[0] || name || 'fan')
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 22);
    const base = baseSource.length >= 3 ? baseSource : `fan_${baseSource || 'user'}`;

    let candidate = base.slice(0, 30);
    let suffix = 1;
    while (await User.exists({ username: candidate })) {
        const tail = `_${suffix}`;
        candidate = `${base.slice(0, 30 - tail.length)}${tail}`;
        suffix += 1;
    }
    return candidate;
}

export async function signup(details, req) {
    const email = details.email.toLowerCase();
    const requestedUsername = details.username?.trim().toLowerCase();
    const username = requestedUsername || (await buildUniqueUsername(email, details.name));

    const existingUser = await User.findOne({
        $or: [{ email }, { username }],
    }).lean();

    if (existingUser) {
        const field = existingUser.email === email ? 'email' : 'username';

        throw new AppError(
            409,
            `An account with this ${field} already exists.`,
            'ACCOUNT_ALREADY_EXISTS',
            { fields: [{ field, message: `This ${field} is already registered.` }] },
        );
    }

    const passwordHash = await hashPassword(details.password);

    const user = await User.create({
        name: details.name,
        username,
        email,
        passwordHash,
        role: 'fan',
    });

    const token = await issueSession(user, req);

    return {
        token,
        user: presentUser(user),
    };
}

export async function login(credentials, req) {
    const email = credentials.email.toLowerCase();
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user) {
        throw new AppError(
            401,
            'Invalid email or password.',
            'INVALID_CREDENTIALS',
        );
    }

    const passwordMatches = await bcrypt.compare(
        credentials.password,
        user.passwordHash,
    );

    if (!passwordMatches) {
        throw new AppError(
            401,
            'Invalid email or password.',
            'INVALID_CREDENTIALS',
        );
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = await issueSession(user, req);

    return {
        token,
        user: presentUser(user),
    };
}

export async function logout(session) {
    if (!session.revokedAt) {
        session.revokedAt = new Date();
        await session.save();
    }
}

export async function requestPasswordReset(email, req) {
    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
        return;
    }

    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(
        Date.now() + env.passwordResetTtlMinutes * 60 * 1000,
    );

    await PasswordResetToken.updateMany(
        { userId: user._id, usedAt: null },
        { $set: { usedAt: new Date() } },
    );

    await PasswordResetToken.create({
        userId: user._id,
        tokenHash,
        expiresAt,
    });

    const baseUrl = env.webUrl.split(',')[0].trim();
    const resetUrl = new URL('/reset-password', baseUrl);
    resetUrl.searchParams.set('token', rawToken);

    try {
        const delivered = await sendPasswordResetEmail({
            to: user.email,
            name: user.name,
            resetUrl: resetUrl.toString(),
            expiresInMinutes: env.passwordResetTtlMinutes,
        });

        if (!delivered && !env.isProduction) {
            logger.info('Development password reset URL generated.', {
                email: user.email,
                resetUrl: resetUrl.toString(),
            });
        }
    } catch (error) {
        logger.error('Password reset email delivery failed.', {
            message: error.message,
        });
    }
}

export async function resetPassword(rawToken, password) {
    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const resetRecord = await PasswordResetToken.findOneAndUpdate(
        {
            tokenHash,
            usedAt: null,
            expiresAt: { $gt: now },
        },
        { $set: { usedAt: now } },
        { new: true },
    );

    if (!resetRecord) {
        throw new AppError(
            400,
            'This password reset link is invalid, expired or has already been used.',
            'INVALID_PASSWORD_RESET_TOKEN',
        );
    }

    try {
        const user = await User.findById(resetRecord.userId).select('+passwordHash');

        if (!user) {
            throw new AppError(400, 'The account no longer exists.', 'ACCOUNT_NOT_FOUND');
        }

        user.passwordHash = await hashPassword(password);
        await user.save();

        await AuthSession.updateMany(
            { userId: user._id, revokedAt: null },
            { $set: { revokedAt: new Date() } },
        );
    } catch (error) {
        await PasswordResetToken.updateOne(
            { _id: resetRecord._id },
            { $set: { usedAt: null } },
        );
        throw error;
    }
}