import { Router } from 'express';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
    blockUserController,
    getChatHistoryController,
    postChatMessageController,
    reportChatMessageController,
} from './chat.controller.js';

const router = Router({ mergeParams: true });

router.get('/', asyncHandler(getChatHistoryController));
router.post('/', authenticate, asyncHandler(postChatMessageController));
router.post('/:messageId/report', authenticate, asyncHandler(reportChatMessageController));
router.post('/block', authenticate, asyncHandler(blockUserController));

export default router;
