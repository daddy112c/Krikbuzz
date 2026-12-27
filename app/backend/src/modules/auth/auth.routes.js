import { Router } from 'express';
import { authenticate } from '../../middleware/authMiddleware.js';
import {
    authenticationLimiter,
    passwordResetLimiter,
} from '../../middleware/rateLimiters.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
    forgotPasswordController,
    loginController,
    logoutController,
    meController,
    resetPasswordController,
    signupController,
} from './auth.controller.js';
import {
    forgotPasswordValidation,
    loginValidation,
    resetPasswordValidation,
    signupValidation,
} from './auth.validation.js';

const router = Router();

router.post(
    '/signup',
    authenticationLimiter,
    signupValidation,
    validateRequest,
    asyncHandler(signupController),
);

router.post(
    '/login',
    authenticationLimiter,
    loginValidation,
    validateRequest,
    asyncHandler(loginController),
);

router.get('/me', authenticate, asyncHandler(meController));
router.post('/logout', authenticate, asyncHandler(logoutController));

router.post(
    '/forgot-password',
    passwordResetLimiter,
    forgotPasswordValidation,
    validateRequest,
    asyncHandler(forgotPasswordController),
);

router.post(
    '/reset-password',
    passwordResetLimiter,
    resetPasswordValidation,
    validateRequest,
    asyncHandler(resetPasswordController),
);

export default router;