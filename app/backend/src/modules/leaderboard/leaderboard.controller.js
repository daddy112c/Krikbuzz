import { sendData } from '../../utils/response.js';
import {
    getGlobalLeaderboard,
    getMatchLeaderboard,
} from './leaderboard.service.js';

export async function getMatchLeaderboardController(req, res) {
    const leaderboard = await getMatchLeaderboard(req.params.id);
    return res.status(200).json({
        success: true,
        message: 'Match leaderboard retrieved.',
        matchId: req.params.id,
        leaderboard,
        data: { matchId: req.params.id, leaderboard },
    });
}

export async function getGlobalLeaderboardController(req, res) {
    const period = req.query.period || 'global';
    const leaderboard = await getGlobalLeaderboard({ period, limit: req.query.limit });
    return sendData(res, { period, leaderboard }, 200, 'Leaderboard retrieved.');
}
