import { Router } from 'express';
import { authenticate } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
    createPredictionController,
    getMatchPredictionsController,
    getMyPredictionsController,
} from './prediction.controller.js';

const router = Router({ mergeParams: true });

router.get('/', asyncHandler(getMatchPredictionsController));
router.get('/me', authenticate, asyncHandler(getMyPredictionsController));
router.post('/', authenticate, asyncHandler(createPredictionController));

export default router;
