import { Router } from 'express';
import { authenticate } from '../../middleware/authMiddleware.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
    getProfileController,
    updateProfileController,
} from './user.controller.js';
import { updateProfileValidation } from './user.validation.js';

const router = Router();

router.use(authenticate);

router.get('/me', asyncHandler(getProfileController));
router.patch(
    '/me',
    updateProfileValidation,
    validateRequest,
    asyncHandler(updateProfileController),
);

export default router;