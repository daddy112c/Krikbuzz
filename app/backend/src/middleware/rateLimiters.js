import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createLimiter({ windowMs, limit, message }) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        skip: () => env.isTest,
        handler: (req, res) => {
            res.status(429).json({
                success: false,
                message,
                error: {
                    code: 'RATE_LIMIT_EXCEEDED',
                },
            });
        },
    });
}

export const authenticationLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 40,
    message: 'Too many authentication attempts. Please try again later.',
});

export const passwordResetLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    message: 'Too many password reset requests. Please try again later.',
});