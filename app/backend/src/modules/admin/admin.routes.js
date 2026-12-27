import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
    createMatchController,
    getDashboardController,
    listMatchesController,
    listUsersController,
    moderateChatController,
    simulateMatchController,
    updateMatchController,
} from './admin.controller.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', asyncHandler(getDashboardController));
router.get('/users', asyncHandler(listUsersController));
router.get('/matches', asyncHandler(listMatchesController));
router.post('/matches', asyncHandler(createMatchController));
router.patch('/matches/:id', asyncHandler(updateMatchController));
router.post('/matches/:id/simulate', asyncHandler(simulateMatchController));
router.patch('/chat/:messageId', asyncHandler(moderateChatController));

export default router;
