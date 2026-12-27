import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, res, next) {
    next(
        new AppError(
            404,
            `Route not found: ${req.method} ${req.originalUrl}`,
            'ROUTE_NOT_FOUND',
        ),
    );
}

export function errorHandler(error, req, res, next) {
    void next;

    let statusCode = error.statusCode || 500;
    let message = error.message || 'Internal server error.';
    let code = error.code || 'INTERNAL_SERVER_ERROR';
    let details = error.details;

    if (error.name === 'ValidationError') {
        statusCode = 422;
        code = 'VALIDATION_ERROR';
        message = 'The submitted data is invalid.';
    }

    if (error.code === 11000) {
        statusCode = 409;
        code = 'DUPLICATE_RESOURCE';
        message = 'A resource with these unique values already exists.';
        details = { fields: Object.keys(error.keyPattern || {}) };
    }

    if (statusCode >= 500) {
        logger.error('Request failed.', {
            method: req.method,
            path: req.originalUrl,
            message: error.message,
            stack: env.isProduction ? undefined : error.stack,
        });

        if (env.isProduction) {
            message = 'Internal server error.';
            details = undefined;
        }
    }

    res.status(statusCode).json({
        success: false,
        message,
        error: {
            code,
            ...(details ? { details } : {}),
        },
    });
}