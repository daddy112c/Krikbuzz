import { sendData } from '../../utils/response.js';
import { AppError } from '../../utils/AppError.js';
import {
    getMatchBalls,
    getMatchCommentary,
    getMatchDetail,
    getMatchScoreboard,
    getMatchScorecard,
    getMatchStatistics,
    listMatches,
    resetDemoMatchCycle,
} from './match.service.js';
import {
    pauseSimulator,
    resumeSimulator,
    stepSimulator,
} from '../simulator/simulator.service.js';
import { AdminAuditLog } from '../../models/AdminAuditLog.js';

export async function listMatchesController(req, res) {
    const matches = await listMatches({
        status: req.query.status,
        tournament: req.query.tournament,
        search: req.query.search,
    });

    return res.status(200).json({
        success: true,
        message: 'Matches retrieved.',
        matches,
        data: { matches },
    });
}

export async function getMatchDetailController(req, res) {
    const match = await getMatchDetail(req.params.id);
    return sendData(res, { match }, 200, 'Match details retrieved.');
}

export async function getMatchScoreboardController(req, res) {
    const scoreboard = await getMatchScoreboard(req.params.id);
    return sendData(res, { scoreboard }, 200, 'Scoreboard retrieved.');
}

export async function getMatchBallsController(req, res) {
    const balls = await getMatchBalls(req.params.id, req.query.since, req.query.limit);
    return res.status(200).json({
        success: true,
        message: 'Deliveries retrieved.',
        balls,
        data: { balls },
    });
}

export async function getMatchCommentaryController(req, res) {
    const commentary = await getMatchCommentary(req.params.id, {
        limit: req.query.limit,
        beforeSeq: req.query.beforeSeq,
    });
    return sendData(res, { commentary }, 200, 'Commentary retrieved.');
}

export async function getMatchScorecardController(req, res) {
    const scorecard = await getMatchScorecard(req.params.id);
    return sendData(res, { scorecard }, 200, 'Scorecard retrieved.');
}

export async function getMatchStatisticsController(req, res) {
    const statistics = await getMatchStatistics(req.params.id);
    return sendData(res, { statistics }, 200, 'Statistics retrieved.');
}

export async function simulateMatchController(req, res) {
    const matchId = req.params.id;
    const { action = 'step', count = 1, batterRuns, extras, extraType, isWicket, wicketType } = req.body || {};

    let result;
    if (action === 'pause') {
        result = { simulator: pauseSimulator() };
    } else if (action === 'resume') {
        result = { simulator: resumeSimulator() };
    } else if (action === 'reset') {
        result = { scoreboard: await resetDemoMatchCycle(matchId) };
    } else {
        const steps = Math.min(20, Math.max(1, Number(count) || 1));
        const override =
            batterRuns !== undefined || extraType !== undefined || isWicket !== undefined
                ? {
                      batterRuns: Number(batterRuns) || 0,
                      extras: Number(extras) || 0,
                      extraType: extraType || 'none',
                      isWicket: Boolean(isWicket),
                      wicketType: wicketType || 'caught',
                  }
                : null;

        const deliveries = [];
        for (let i = 0; i < steps; i += 1) {
            const stepResult = await stepSimulator(matchId, override);
            if (!stepResult) break;
            deliveries.push(stepResult.ball);
        }

        if (deliveries.length === 0) {
            throw new AppError(404, `Unable to simulate delivery for match "${matchId}".`, 'SIMULATION_FAILED');
        }

        result = {
            matchId,
            deliveries,
            ball: deliveries[deliveries.length - 1],
            scoreboard: await getMatchScoreboard(matchId),
        };
    }

    await AdminAuditLog.create({
        adminId: req.user._id,
        action: `match:simulate:${action}`,
        targetType: 'match',
        targetId: matchId,
        metadata: { count },
        ipAddress: req.ip || '',
        userAgent: req.get('user-agent') || '',
    }).catch(() => {});

    return sendData(res, result, 200, 'Simulation action completed.');
}
