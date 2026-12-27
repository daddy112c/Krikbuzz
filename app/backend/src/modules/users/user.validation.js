import { body } from 'express-validator';

export const updateProfileValidation = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 80 })
        .withMessage('Name must contain between 2 and 80 characters.'),
    body('username')
        .optional()
        .trim()
        .toLowerCase()
        .isLength({ min: 3, max: 30 })
        .withMessage('Username must contain between 3 and 30 characters.')
        .matches(/^[a-z0-9_]+$/)
        .withMessage('Username may contain only lowercase letters, numbers and underscores.'),
    body('avatar')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Avatar URL is too long.')
        .custom((value) => {
            if (!value) {
                return true;
            }

            try {
                const url = new URL(value);
                return ['http:', 'https:'].includes(url.protocol);
            } catch {
                return false;
            }
        })
        .withMessage('Avatar must be an HTTP or HTTPS URL, or an empty string.'),
];