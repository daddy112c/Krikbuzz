import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getGlobalLeaderboardController } from './leaderboard.controller.js';

const router = Router();

router.get('/', asyncHandler(getGlobalLeaderboardController));

export default router;
