import { body } from 'express-validator';

const nameValidation = body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must contain between 2 and 80 characters.');

const usernameValidation = body('username')
    .optional({ values: 'falsy' })
    .trim()
    .toLowerCase()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must contain between 3 and 30 characters.')
    .matches(/^[a-z0-9_]+$/)
    .withMessage('Username may contain only lowercase letters, numbers and underscores.');

const emailValidation = body('email')
    .trim()
    .isEmail()
    .withMessage('Enter a valid email address.')
    .normalizeEmail({
        gmail_remove_dots: false,
        gmail_remove_subaddress: false,
        outlookdotcom_remove_subaddress: false,
        yahoo_remove_subaddress: false,
        icloud_remove_subaddress: false,
    })
    .isLength({ max: 254 })
    .withMessage('Email address is too long.');

const newPasswordValidation = body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must contain between 8 and 128 characters.')
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 UTF-8 bytes.');

export const signupValidation = [
    nameValidation,
    usernameValidation,
    emailValidation,
    newPasswordValidation,
];

export const loginValidation = [
    emailValidation,
    body('password')
        .isString()
        .isLength({ min: 1, max: 128 })
        .withMessage('Password is required.'),
];

export const forgotPasswordValidation = [emailValidation];

export const resetPasswordValidation = [
    body('token')
        .isString()
        .isLength({ min: 32, max: 256 })
        .withMessage('A valid password reset token is required.'),
    newPasswordValidation,
];