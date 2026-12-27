import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AuthSession } from '../models/AuthSession.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function hashToken(token) {
    return createHash('sha256').update(token).digest('hex');
}

function extractBearerToken(req) {
    const authorization = req.get('authorization') || '';
    const [scheme, token] = authorization.split(' ');

    if (scheme !== 'Bearer' || !token) {
        throw new AppError(
            401,
            'Authentication is required.',
            'AUTHENTICATION_REQUIRED',
        );
    }

    return token;
}

export const authenticate = asyncHandler(async (req, res, next) => {
    const token = extractBearerToken(req);
    let payload;

    try {
        payload = jwt.verify(token, env.jwtSecret, {
            algorithms: ['HS256'],
            issuer: 'krikbuzz-live',
            audience: 'krikbuzz-web',
        });
    } catch {
        throw new AppError(
            401,
            'Your session is invalid or has expired.',
            'INVALID_ACCESS_TOKEN',
        );
    }

    if (
        payload.type !== 'access' ||
        typeof payload.sub !== 'string' ||
        typeof payload.sid !== 'string'
    ) {
        throw new AppError(401, 'Invalid access token.', 'INVALID_ACCESS_TOKEN');
    }

    const session = await AuthSession.findOne({
        _id: payload.sid,
        userId: payload.sub,
        tokenHash: hashToken(token),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
    });

    if (!session) {
        throw new AppError(
            401,
            'Your session has been revoked or has expired.',
            'SESSION_NOT_ACTIVE',
        );
    }

    const user = await User.findById(payload.sub);

    if (!user) {
        throw new AppError(401, 'The account no longer exists.', 'ACCOUNT_NOT_FOUND');
    }

    req.auth = { token, session, user };
    req.user = user;

    AuthSession.updateOne(
        { _id: session._id },
        { $set: { lastUsedAt: new Date() } },
    )
        .exec()
        .catch(() => {
            // A noncritical usage timestamp must not break an authenticated request.
        });

    return next();
});

export function authorize(...roles) {
    return function roleAuthorization(req, res, next) {
        if (!req.user) {
            return next(
                new AppError(401, 'Authentication is required.', 'AUTHENTICATION_REQUIRED'),
            );
        }

        if (!roles.includes(req.user.role)) {
            return next(
                new AppError(
                    403,
                    'You do not have permission to perform this action.',
                    'INSUFFICIENT_PERMISSIONS',
                ),
            );
        }

        return next();
    };
}