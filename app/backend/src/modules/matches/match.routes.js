import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/authMiddleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import predictionRoutes from '../predictions/prediction.routes.js';
import chatRoutes from '../chat/chat.routes.js';
import { getMatchLeaderboardController } from '../leaderboard/leaderboard.controller.js';
import { askMatchController } from '../ai/ai.controller.js';
import {
    getMatchBallsController,
    getMatchCommentaryController,
    getMatchDetailController,
    getMatchScoreboardController,
    getMatchScorecardController,
    getMatchStatisticsController,
    listMatchesController,
    simulateMatchController,
} from './match.controller.js';

const router = Router();

router.get('/', asyncHandler(listMatchesController));
router.get('/:id', asyncHandler(getMatchDetailController));
router.get('/:id/scoreboard', asyncHandler(getMatchScoreboardController));
router.get('/:id/balls', asyncHandler(getMatchBallsController));
router.get('/:id/commentary', asyncHandler(getMatchCommentaryController));
router.get('/:id/scorecard', asyncHandler(getMatchScorecardController));
router.get('/:id/statistics', asyncHandler(getMatchStatisticsController));
router.get('/:id/leaderboard', asyncHandler(getMatchLeaderboardController));
router.post('/:id/ask', asyncHandler(askMatchController));
router.post('/:id/simulate', authenticate, authorize('admin'), asyncHandler(simulateMatchController));

router.use('/:id/predictions', predictionRoutes);
router.use('/:id/chat', chatRoutes);

export default router;
