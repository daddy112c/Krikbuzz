import { validationResult } from 'express-validator';
import { AppError } from '../utils/AppError.js';

export function validateRequest(req, res, next) {
    const result = validationResult(req);

    if (result.isEmpty()) {
        return next();
    }

    return next(
        new AppError(
            422,
            'Please correct the highlighted fields.',
            'VALIDATION_ERROR',
            {
                fields: result.array({ onlyFirstError: true }).map((error) => ({
                    field: error.path,
                    message: error.msg,
                })),
            },
        ),
    );
}