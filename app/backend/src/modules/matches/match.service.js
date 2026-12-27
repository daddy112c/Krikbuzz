import { Match } from '../../models/Match.js';
import { Innings } from '../../models/Innings.js';
import { Ball } from '../../models/Ball.js';
import { Commentary } from '../../models/Commentary.js';
import { BattingScorecard } from '../../models/BattingScorecard.js';
import { BowlingScorecard } from '../../models/BowlingScorecard.js';
import { MatchStatistic } from '../../models/MatchStatistic.js';
import { MatchResult } from '../../models/MatchResult.js';
import { AISummary } from '../../models/AISummary.js';
import { Player } from '../../models/Player.js';
import { Team } from '../../models/Team.js';
import { Prediction } from '../../models/Prediction.js';
import { User } from '../../models/User.js';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { findMatchOrThrow } from '../../utils/matchLookup.js';
import {
    calculateEconomy,
    calculateRequiredRunRate,
    calculateRunRate,
    calculateStrikeRate,
    computeDelivery,
    computeMatchResult,
    formatBallOutcome,
    formatDismissal,
    formatOvers,
    getDeliveryCoordinate,
    scorePrediction,
    shouldEndInnings,
} from '../cricket/scoringEngine.js';
import {
    generateBallCommentary,
    generateInningsSummary,
} from '../ai/aiService.js';
import { emitMatchEvent, formatBallPayload } from '../../websocket/io.js';

function getMaxOvers(match) {
    return match.isDemoMatch ? env.demoOversPerInnings : 20;
}

export function buildInningsSummaryView(innings, maxOvers = 20) {
    if (!innings) return null;
    const overs = formatOvers(innings.legalBalls);
    const runRate = calculateRunRate(innings.totalRuns, innings.legalBalls);
    const requiredRunRate =
        innings.inningsNumber === 2 && innings.target
            ? calculateRequiredRunRate(innings.target, innings.totalRuns, innings.legalBalls, maxOvers)
            : null;

    return {
        id: String(innings._id),
        matchId: innings.matchId,
        inningsNumber: innings.inningsNumber,
        battingTeam: innings.battingTeam
            ? {
                  id: String(innings.battingTeam._id || innings.battingTeam),
                  name: innings.battingTeam.name || '',
                  shortName: innings.battingTeam.shortName || '',
                  primaryColor: innings.battingTeam.primaryColor || '#16C784',
                  badge: innings.battingTeam.badge || '',
              }
            : null,
        bowlingTeam: innings.bowlingTeam
            ? {
                  id: String(innings.bowlingTeam._id || innings.bowlingTeam),
                  name: innings.bowlingTeam.name || '',
                  shortName: innings.bowlingTeam.shortName || '',
                  primaryColor: innings.bowlingTeam.primaryColor || '#16C784',
                  badge: innings.bowlingTeam.badge || '',
              }
            : null,
        totalRuns: innings.totalRuns,
        wickets: innings.wickets,
        legalBalls: innings.legalBalls,
        overs,
        maxOvers,
        runRate,
        requiredRunRate,
        target: innings.target || null,
        extras: innings.extras || { total: 0, wides: 0, noBalls: 0, byes: 0, legByes: 0 },
        status: innings.status,
        strikerId: innings.striker ? String(innings.striker._id || innings.striker) : null,
        nonStrikerId: innings.nonStriker ? String(innings.nonStriker._id || innings.nonStriker) : null,
        currentBowlerId: innings.currentBowler ? String(innings.currentBowler._id || innings.currentBowler) : null,
    };
}

export async function listMatches({ status, tournament, search } = {}) {
    const filter = {};
    if (status && ['scheduled', 'live', 'completed', 'abandoned'].includes(status)) {
        filter.status = status;
    }
    if (tournament) {
        filter.tournament = tournament;
    }

    const matches = await Match.find(filter)
        .populate('teamA', 'name shortName badge primaryColor logo')
        .populate('teamB', 'name shortName badge primaryColor logo')
        .populate('battingTeam', 'name shortName badge primaryColor')
        .populate('bowlingTeam', 'name shortName badge primaryColor')
        .sort({ status: 1, scheduledAt: 1 })
        .lean();

    const matchIds = matches.map((m) => m.matchId);
    const inningsList = await Innings.find({ matchId: { $in: matchIds } })
        .populate('battingTeam', 'name shortName primaryColor badge')
        .populate('bowlingTeam', 'name shortName primaryColor badge')
        .lean();

    const inningsByMatch = new Map();
    for (const inn of inningsList) {
        const list = inningsByMatch.get(inn.matchId) || [];
        list.push(inn);
        inningsByMatch.set(inn.matchId, list);
    }

    let results = matches.map((match) => {
        const matchInnings = (inningsByMatch.get(match.matchId) || []).sort(
            (a, b) => a.inningsNumber - b.inningsNumber,
        );
        const maxOvers = getMaxOvers(match);
        const current = matchInnings.find((i) => i.inningsNumber === match.currentInnings) || matchInnings[matchInnings.length - 1] || null;
        return {
            matchId: match.matchId,
            tournament: match.tournament,
            venue: match.venue,
            scheduledAt: match.scheduledAt,
            status: match.status,
            isDemoMatch: match.isDemoMatch,
            currentInnings: match.currentInnings,
            maxOvers,
            result: match.result || '',
            teamA: match.teamA,
            teamB: match.teamB,
            innings: matchInnings.map((inn) => buildInningsSummaryView(inn, maxOvers)),
            currentScore: current
                ? {
                      battingTeam: current.battingTeam?.shortName || '',
                      totalRuns: current.totalRuns,
                      wickets: current.wickets,
                      overs: formatOvers(current.legalBalls),
                      runRate: calculateRunRate(current.totalRuns, current.legalBalls),
                      target: current.target || null,
                  }
                : null,
        };
    });

    if (search) {
        const q = search.toLowerCase();
        results = results.filter(
            (m) =>
                m.matchId.toLowerCase().includes(q) ||
                m.tournament.toLowerCase().includes(q) ||
                m.venue.toLowerCase().includes(q) ||
                m.teamA?.name?.toLowerCase().includes(q) ||
                m.teamB?.name?.toLowerCase().includes(q) ||
                m.teamA?.shortName?.toLowerCase().includes(q) ||
                m.teamB?.shortName?.toLowerCase().includes(q),
        );
    }

    // Prioritize live matches first, then scheduled, then completed
    const order = { live: 0, scheduled: 1, completed: 2, abandoned: 3 };
    results.sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));

    return results;
}

export async function getMatchScoreboard(matchId) {
    const match = await findMatchOrThrow(matchId);
    const maxOvers = getMaxOvers(match);
    const inningsDocs = await Innings.find({ matchId: match.matchId })
        .populate('battingTeam', 'name shortName badge primaryColor')
        .populate('bowlingTeam', 'name shortName badge primaryColor')
        .populate('striker', 'name shortName role')
        .populate('nonStriker', 'name shortName role')
        .populate('currentBowler', 'name shortName role bowlingStyle')
        .sort({ inningsNumber: 1 })
        .lean();

    const currentInn =
        inningsDocs.find((i) => i.inningsNumber === match.currentInnings) ||
        inningsDocs[inningsDocs.length - 1] ||
        null;

    let currentBatters = [];
    let currentBowler = null;
    let thisOverBalls = [];
    let lastSeq = 0;

    if (currentInn) {
        const creaseIds = [currentInn.striker?._id, currentInn.nonStriker?._id].filter(Boolean);
        if (creaseIds.length) {
            const batCards = await BattingScorecard.find({
                inningsId: currentInn._id,
                playerId: { $in: creaseIds },
            })
                .populate('playerId', 'name shortName role')
                .lean();

            currentBatters = batCards.map((c) => ({
                playerId: String(c.playerId?._id || c.playerId),
                name: c.playerId?.name || 'Batter',
                shortName: c.playerId?.shortName || '',
                runs: c.runs,
                balls: c.balls,
                fours: c.fours,
                sixes: c.sixes,
                strikeRate: calculateStrikeRate(c.runs, c.balls),
                isStriker: String(c.playerId?._id) === String(currentInn.striker?._id),
            }));
            currentBatters.sort((a, b) => Number(b.isStriker) - Number(a.isStriker));
        }

        if (currentInn.currentBowler?._id) {
            const bowlCard = await BowlingScorecard.findOne({
                inningsId: currentInn._id,
                playerId: currentInn.currentBowler._id,
            })
                .populate('playerId', 'name shortName bowlingStyle')
                .lean();

            currentBowler = {
                playerId: String(currentInn.currentBowler._id),
                name: currentInn.currentBowler.name,
                shortName: currentInn.currentBowler.shortName,
                overs: formatOvers(bowlCard?.legalBalls || 0),
                runsConceded: bowlCard?.runsConceded || 0,
                wickets: bowlCard?.wickets || 0,
                economy: calculateEconomy(bowlCard?.runsConceded || 0, bowlCard?.legalBalls || 0),
            };
        }

        const recentBalls = await Ball.find({ matchId: match.matchId, inningsId: currentInn._id })
            .sort({ seq: -1 })
            .limit(12)
            .lean();

        if (recentBalls.length) {
            const targetOver = recentBalls[0].over;
            thisOverBalls = recentBalls
                .filter((b) => b.over === targetOver)
                .sort((a, b) => a.seq - b.seq)
                .map((b) => ({
                    seq: b.seq,
                    label: `${b.over}.${b.ball}`,
                    outcome: formatBallOutcome(b),
                    totalRuns: b.totalRuns,
                    isWicket: b.isWicket,
                    isLegal: b.isLegal,
                    extraType: b.extraType,
                    batterRuns: b.batterRuns,
                }));
        }
    }

    const latestBall = await Ball.findOne({ matchId: match.matchId })
        .sort({ seq: -1 })
        .select('seq')
        .lean();
    lastSeq = latestBall?.seq || 0;

    const currentView = buildInningsSummaryView(currentInn, maxOvers);
    const upcomingOverNumber = currentInn
        ? Math.floor(currentInn.legalBalls / 6) + (currentInn.legalBalls % 6 === 0 ? 1 : 2)
        : 1;

    return {
        matchId: match.matchId,
        tournament: match.tournament,
        venue: match.venue,
        scheduledAt: match.scheduledAt,
        status: match.status,
        isDemoMatch: match.isDemoMatch,
        result: match.result || '',
        maxOvers,
        currentInnings: match.currentInnings,
        lastSeq,
        upcomingPredictionOver:
            match.status === 'live' && upcomingOverNumber <= maxOvers
                ? { innings: match.currentInnings || 1, over: upcomingOverNumber }
                : null,
        teamA: match.teamA,
        teamB: match.teamB,
        innings: inningsDocs.map((i) => buildInningsSummaryView(i, maxOvers)),
        current: currentView,
        currentBatters,
        currentBowler,
        thisOver: thisOverBalls,
    };
}

export async function getMatchDetail(matchId) {
    const [scoreboard, matchDoc, summaries, resultDoc] = await Promise.all([
        getMatchScoreboard(matchId),
        findMatchOrThrow(matchId),
        AISummary.find({ matchId }).sort({ createdAt: -1 }).lean(),
        MatchResult.findOne({ matchId }).populate('winnerTeam', 'name shortName').lean(),
    ]);

    const [squadA, squadB] = await Promise.all([
        Player.find({ teamId: matchDoc.teamA._id }).sort({ battingPosition: 1, name: 1 }).lean(),
        Player.find({ teamId: matchDoc.teamB._id }).sort({ battingPosition: 1, name: 1 }).lean(),
    ]);

    return {
        ...scoreboard,
        startedAt: matchDoc.startedAt,
        completedAt: matchDoc.completedAt,
        playingXI: {
            teamA: squadA,
            teamB: squadB,
        },
        aiSummaries: summaries,
        matchResult: resultDoc,
    };
}

export async function getMatchBalls(matchId, since = 0, limit = 300) {
    await findMatchOrThrow(matchId);
    const safeSince = Math.max(0, Math.floor(Number(since) || 0));
    const safeLimit = Math.min(500, Math.max(1, Math.floor(Number(limit) || 300)));

    const docs = await Ball.find({
        matchId,
        seq: { $gt: safeSince },
    })
        .sort({ seq: 1 })
        .limit(safeLimit)
        .populate('batsman', 'name shortName')
        .populate('nonStriker', 'name shortName')
        .populate('bowler', 'name shortName')
        .lean();

    const ballIds = docs.map((d) => d._id);
    const commentaryDocs = ballIds.length
        ? await Commentary.find({ ballId: { $in: ballIds } }).lean()
        : [];
    const commentaryMap = new Map(commentaryDocs.map((c) => [String(c.ballId), c.text]));

    return docs.map((doc) => formatBallPayload(doc, commentaryMap.get(String(doc._id)) || ''));
}

export async function getMatchCommentary(matchId, { limit = 60, beforeSeq } = {}) {
    await findMatchOrThrow(matchId);
    const safeLimit = Math.min(200, Math.max(1, Math.floor(Number(limit) || 60)));
    const filter = { matchId };
    if (beforeSeq && Number(beforeSeq) > 0) {
        filter.sequence = { $lt: Number(beforeSeq) };
    }

    const docs = await Commentary.find(filter)
        .sort({ sequence: -1 })
        .limit(safeLimit)
        .populate({
            path: 'ballId',
            populate: [
                { path: 'batsman', select: 'name shortName' },
                { path: 'bowler', select: 'name shortName' },
            ],
        })
        .lean();

    return docs.map((c) => {
        const b = c.ballId;
        return {
            id: String(c._id),
            matchId: c.matchId,
            seq: c.sequence,
            text: c.text,
            provider: c.provider,
            status: c.status,
            createdAt: c.createdAt,
            ball: b
                ? {
                      over: b.over,
                      overNumber: b.over + 1,
                      ball: b.ball,
                      label: `${b.over}.${b.ball}`,
                      outcome: formatBallOutcome(b),
                      totalRuns: b.totalRuns,
                      batterRuns: b.batterRuns,
                      extras: b.extras,
                      extraType: b.extraType,
                      isWicket: b.isWicket,
                      wicketType: b.wicketType,
                      batsmanName: b.batsman?.name || '',
                      bowlerName: b.bowler?.name || '',
                      totalRunsAfter: b.totalRunsAfter,
                      wicketsAfter: b.wicketsAfter,
                  }
                : null,
        };
    });
}

export async function getMatchScorecard(matchId) {
    const match = await findMatchOrThrow(matchId);
    const maxOvers = getMaxOvers(match);
    const inningsDocs = await Innings.find({ matchId: match.matchId })
        .populate('battingTeam', 'name shortName badge primaryColor')
        .populate('bowlingTeam', 'name shortName badge primaryColor')
        .sort({ inningsNumber: 1 })
        .lean();

    const result = [];
    for (const inn of inningsDocs) {
        const [batting, bowling, wicketBalls] = await Promise.all([
            BattingScorecard.find({ inningsId: inn._id })
                .populate('playerId', 'name shortName role battingStyle')
                .sort({ battingPosition: 1 })
                .lean(),
            BowlingScorecard.find({ inningsId: inn._id })
                .populate('playerId', 'name shortName bowlingStyle')
                .sort({ legalBalls: -1, wickets: -1 })
                .lean(),
            Ball.find({ inningsId: inn._id, isWicket: true })
                .populate('batsman', 'name shortName')
                .populate('wicketPlayer', 'name shortName')
                .sort({ seq: 1 })
                .lean(),
        ]);

        result.push({
            ...buildInningsSummaryView(inn, maxOvers),
            batting: batting.map((row) => ({
                playerId: String(row.playerId?._id || row.playerId),
                name: row.playerId?.name || 'Batter',
                shortName: row.playerId?.shortName || '',
                role: row.playerId?.role || '',
                battingPosition: row.battingPosition,
                hasBatted: row.hasBatted,
                runs: row.runs,
                balls: row.balls,
                fours: row.fours,
                sixes: row.sixes,
                strikeRate: calculateStrikeRate(row.runs, row.balls),
                isOut: row.isOut,
                dismissal: row.dismissal || (row.hasBatted ? 'not out' : ''),
                isStriker: row.isStriker,
            })),
            bowling: bowling.map((row) => ({
                playerId: String(row.playerId?._id || row.playerId),
                name: row.playerId?.name || 'Bowler',
                shortName: row.playerId?.shortName || '',
                overs: formatOvers(row.legalBalls),
                legalBalls: row.legalBalls,
                runsConceded: row.runsConceded,
                wickets: row.wickets,
                maidens: row.maidens,
                wides: row.wides,
                noBalls: row.noBalls,
                economy: calculateEconomy(row.runsConceded, row.legalBalls),
            })),
            fallOfWickets: wicketBalls.map((wb, idx) => ({
                wicketNumber: idx + 1,
                score: `${wb.totalRunsAfter}-${wb.wicketsAfter}`,
                over: formatOvers(wb.legalBallsAfter),
                batterName: wb.wicketPlayer?.name || wb.batsman?.name || 'Batter',
            })),
        });
    }

    return { matchId: match.matchId, status: match.status, result: match.result, innings: result };
}

export async function getMatchStatistics(matchId) {
    const match = await findMatchOrThrow(matchId);
    const maxOvers = getMaxOvers(match);
    const [statsDocs, inningsDocs, balls] = await Promise.all([
        MatchStatistic.find({ matchId }).sort({ inningsNumber: 1 }).lean(),
        Innings.find({ matchId }).populate('battingTeam', 'name shortName primaryColor').sort({ inningsNumber: 1 }).lean(),
        Ball.find({ matchId }).sort({ seq: 1 }).lean(),
    ]);

    const overByOver = inningsDocs.map((inn) => {
        const innBalls = balls.filter((b) => String(b.inningsId) === String(inn._id));
        const grouped = new Map();
        for (const b of innBalls) {
            const key = b.over + 1;
            const entry = grouped.get(key) || { over: key, runs: 0, wickets: 0, fours: 0, sixes: 0 };
            entry.runs += b.totalRuns;
            if (b.isWicket) entry.wickets += 1;
            if (b.batterRuns === 4) entry.fours += 1;
            if (b.batterRuns === 6) entry.sixes += 1;
            grouped.set(key, entry);
        }
        return {
            inningsNumber: inn.inningsNumber,
            battingTeam: inn.battingTeam?.shortName || '',
            primaryColor: inn.battingTeam?.primaryColor || '#16C784',
            overs: Array.from(grouped.values()).sort((a, b) => a.over - b.over),
        };
    });

    const summaries = await AISummary.find({ matchId }).sort({ createdAt: -1 }).lean();

    return {
        matchId: match.matchId,
        maxOvers,
        stats: statsDocs,
        overByOver,
        aiSummaries: summaries,
    };
}

/**
 * Builds deterministic verified JSON facts object for "Ask the Match" and AI summaries.
 */
export async function buildMatchFacts(matchId) {
    const [match, scorecard, balls] = await Promise.all([
        findMatchOrThrow(matchId),
        getMatchScorecard(matchId),
        Ball.find({ matchId })
            .sort({ seq: -1 })
            .limit(24)
            .populate('batsman', 'name')
            .populate('bowler', 'name')
            .lean(),
    ]);

    const currentInn =
        scorecard.innings.find((i) => i.inningsNumber === match.currentInnings) ||
        scorecard.innings[scorecard.innings.length - 1] ||
        null;

    const batting = [];
    const bowling = [];

    for (const inn of scorecard.innings) {
        for (const b of inn.batting) {
            if (b.hasBatted || b.balls > 0 || b.runs > 0) {
                batting.push({
                    innings: inn.inningsNumber,
                    team: inn.battingTeam?.shortName || '',
                    name: b.name,
                    runs: b.runs,
                    balls: b.balls,
                    fours: b.fours,
                    sixes: b.sixes,
                    strikeRate: b.strikeRate,
                    isOut: b.isOut,
                    dismissal: b.dismissal,
                    isStriker: b.isStriker,
                });
            }
        }
        for (const bw of inn.bowling) {
            if (bw.legalBalls > 0 || bw.wickets > 0 || bw.runsConceded > 0) {
                bowling.push({
                    innings: inn.inningsNumber,
                    team: inn.bowlingTeam?.shortName || '',
                    name: bw.name,
                    overs: bw.overs,
                    legalBalls: bw.legalBalls,
                    runsConceded: bw.runsConceded,
                    wickets: bw.wickets,
                    economy: bw.economy,
                });
            }
        }
    }

    return {
        match: {
            matchId: match.matchId,
            tournament: match.tournament,
            venue: match.venue,
            status: match.status,
            teamA: match.teamA?.name || '',
            teamB: match.teamB?.name || '',
            result: match.result || '',
        },
        currentInnings: currentInn
            ? {
                  inningsNumber: currentInn.inningsNumber,
                  battingTeam: currentInn.battingTeam?.name || '',
                  bowlingTeam: currentInn.bowlingTeam?.name || '',
                  totalRuns: currentInn.totalRuns,
                  wickets: currentInn.wickets,
                  overs: currentInn.overs,
                  runRate: currentInn.runRate,
                  requiredRunRate: currentInn.requiredRunRate,
                  target: currentInn.target,
                  extras: currentInn.extras,
              }
            : null,
        batting,
        bowling,
        recentBalls: balls.map((b) => ({
            seq: b.seq,
            over: b.over,
            ball: b.ball,
            totalRuns: b.totalRuns,
            isWicket: b.isWicket,
            outcome: formatBallOutcome(b),
            batsman: b.batsman?.name || '',
            bowler: b.bowler?.name || '',
        })),
    };
}

/**
 * Scores all pending predictions for a completed over exactly once.
 */
export async function scoreOverPredictions(matchId, inningsNumber, overNumber, actualRunsInOver) {
    const pending = await Prediction.find({
        matchId,
        innings: inningsNumber,
        over: overNumber,
        status: 'pending',
    });

    if (!pending.length) return [];

    const scoredResults = [];
    for (const pred of pending) {
        const { actualBucket, points } = scorePrediction(pred.bucket, actualRunsInOver);
        const updated = await Prediction.findOneAndUpdate(
            { _id: pred._id, status: 'pending' },
            {
                $set: {
                    actualBucket,
                    points,
                    status: 'scored',
                    scoredAt: new Date(),
                },
            },
            { new: true },
        );

        if (!updated) continue;

        const isExact = points === 10;
        await User.updateOne(
            { _id: updated.userId },
            {
                $inc: {
                    totalPoints: points,
                    correctPredictions: isExact ? 1 : 0,
                },
            },
        );

        scoredResults.push({
            predictionId: String(updated._id),
            userId: String(updated.userId),
            innings: inningsNumber,
            over: overNumber,
            bucket: updated.bucket,
            actualBucket,
            points,
            actualRunsInOver,
        });
    }

    if (scoredResults.length) {
        await emitMatchEvent(matchId, 'prediction:scored', {
            matchId,
            innings: inningsNumber,
            over: overNumber,
            actualRunsInOver,
            results: scoredResults,
        });
        await emitMatchEvent(matchId, 'leaderboard:updated', {
            matchId,
            updatedAt: new Date().toISOString(),
        });
    }

    return scoredResults;
}

/**
 * Prepares or fetches an in-progress innings with opening batters and bowler.
 */
export async function ensureActiveInnings(match) {
    let innings = await Innings.findOne({
        matchId: match.matchId,
        inningsNumber: match.currentInnings || 1,
    });

    if (!innings || innings.status === 'completed') {
        const inningsNumber = match.currentInnings === 1 && innings?.status === 'completed' ? 2 : 1;
        const firstBat = match.battingTeam || match.teamA._id || match.teamA;
        const firstBowl = match.bowlingTeam || match.teamB._id || match.teamB;
        const battingTeamId = inningsNumber === 1 ? firstBat : firstBowl;
        const bowlingTeamId = inningsNumber === 1 ? firstBowl : firstBat;
        const target = inningsNumber === 2 && innings ? innings.totalRuns + 1 : null;

        const [batSquad, bowlSquad] = await Promise.all([
            Player.find({ teamId: battingTeamId }).sort({ battingPosition: 1, name: 1 }).lean(),
            Player.find({ teamId: bowlingTeamId }).sort({ battingPosition: -1, name: 1 }).lean(),
        ]);

        const bowlers = bowlSquad.filter((p) => ['bowler', 'all-rounder'].includes(p.role));
        const openingBowler = bowlers[0] || bowlSquad[bowlSquad.length - 1] || null;

        innings = await Innings.findOneAndUpdate(
            { matchId: match.matchId, inningsNumber },
            {
                $setOnInsert: {
                    matchId: match.matchId,
                    inningsNumber,
                    battingTeam: battingTeamId,
                    bowlingTeam: bowlingTeamId,
                    striker: batSquad[0]?._id || null,
                    nonStriker: batSquad[1]?._id || null,
                    currentBowler: openingBowler?._id || null,
                    target,
                    status: 'in-progress',
                    startedAt: new Date(),
                },
            },
            { upsert: true, new: true },
        );

        await Match.updateOne(
            { _id: match._id },
            {
                $set: {
                    status: 'live',
                    currentInnings: inningsNumber,
                    battingTeam: battingTeamId,
                    bowlingTeam: bowlingTeamId,
                    startedAt: match.startedAt || new Date(),
                },
            },
        );
    }

    return innings;
}

/**
 * Generates an async innings summary with 3 highlights and persists to AISummary.
 */
async function triggerInningsSummaryAsync(matchId, inningsId, inningsNumber, lastSeq) {
    try {
        const scorecard = await getMatchScorecard(matchId);
        const inn = scorecard.innings.find((i) => i.inningsNumber === inningsNumber);
        if (!inn) return;

        const summaryFacts = {
            matchId,
            inningsNumber,
            battingTeam: inn.battingTeam?.name || '',
            bowlingTeam: inn.bowlingTeam?.name || '',
            totalRuns: inn.totalRuns,
            wickets: inn.wickets,
            overs: inn.overs,
            runRate: inn.runRate,
            extras: inn.extras,
            batting: inn.batting.filter((b) => b.hasBatted),
            bowling: inn.bowling.filter((b) => b.legalBalls > 0),
        };

        const aiResult = await generateInningsSummary(summaryFacts);
        const doc = await AISummary.findOneAndUpdate(
            { matchId, inningsId, kind: 'innings' },
            {
                $set: {
                    summary: aiResult.summary,
                    highlights: aiResult.highlights,
                    provider: aiResult.provider,
                    status: aiResult.provider === 'fallback' ? 'fallback' : 'generated',
                    sourceLastSequence: lastSeq,
                },
            },
            { upsert: true, new: true },
        );

        await emitMatchEvent(matchId, 'summary:innings', {
            matchId,
            inningsNumber,
            summary: doc.summary,
            highlights: doc.highlights,
            provider: doc.provider,
        });
    } catch (error) {
        logger.warn('Failed to generate innings summary.', {
            matchId,
            inningsNumber,
            message: error.message,
        });
    }
}

/**
 * Atomically allocates the next monotonic ball sequence, persists the ball + scorecards + statistics,
 * emits live Socket.IO event immediately (NEVER blocked by AI!), scores completed overs,
 * and triggers async AI commentary + innings summaries.
 */
export async function recordDelivery(matchId, rawDelivery = {}) {
    const match = await Match.findOne({ matchId });
    if (!match) {
        throw new Error(`Match ${matchId} not found.`);
    }

    const maxOvers = getMaxOvers(match);
    const innings = await ensureActiveInnings(match);

    if (innings.status === 'completed') {
        return null;
    }

    const [batSquad, bowlSquad] = await Promise.all([
        Player.find({ teamId: innings.battingTeam }).sort({ battingPosition: 1, name: 1 }).lean(),
        Player.find({ teamId: innings.bowlingTeam }).sort({ battingPosition: -1, name: 1 }).lean(),
    ]);

    const strikerId = innings.striker || batSquad[0]?._id;
    const nonStrikerId = innings.nonStriker || batSquad[1]?._id;
    const bowlerPool = bowlSquad.filter((p) => ['bowler', 'all-rounder'].includes(p.role));
    const currentBowlerId = innings.currentBowler || bowlerPool[0]?._id || bowlSquad[0]?._id;

    const strikerDoc = batSquad.find((p) => String(p._id) === String(strikerId)) || batSquad[0];
    const nonStrikerDoc = batSquad.find((p) => String(p._id) === String(nonStrikerId)) || batSquad[1];
    const bowlerDoc = bowlSquad.find((p) => String(p._id) === String(currentBowlerId)) || bowlSquad[0];

    // Atomic monotonic sequence allocation on Match document
    const seqDoc = await Match.findOneAndUpdate(
        { _id: match._id },
        { $inc: { nextBallSeq: 1 } },
        { new: true, projection: { nextBallSeq: 1 } },
    ).lean();
    const seq = (seqDoc?.nextBallSeq || 2) - 1;

    const coord = getDeliveryCoordinate(innings.legalBalls);
    const calc = computeDelivery(rawDelivery);

    const totalRunsAfter = innings.totalRuns + calc.totalRuns;
    const wicketsAfter = Math.min(10, innings.wickets + (calc.isWicket ? 1 : 0));
    const legalBallsAfter = innings.legalBalls + (calc.isLegal ? 1 : 0);

    const ball = await Ball.create({
        matchId: match.matchId,
        inningsId: innings._id,
        seq,
        over: coord.over,
        ball: coord.ball,
        batsman: strikerDoc._id,
        nonStriker: nonStrikerDoc?._id || null,
        bowler: bowlerDoc._id,
        batterRuns: calc.batterRuns,
        extras: calc.extras,
        extraType: calc.extraType,
        totalRuns: calc.totalRuns,
        isLegal: calc.isLegal,
        isWicket: calc.isWicket,
        wicketType: calc.wicketType,
        wicketPlayer: calc.isWicket ? strikerDoc._id : null,
        deliveryType: rawDelivery.deliveryType || (calc.isWicket ? 'wicket' : calc.batterRuns >= 4 ? 'boundary' : 'standard'),
        totalRunsAfter,
        wicketsAfter,
        legalBallsAfter,
    });

    // Lock pending predictions for this over when its first delivery starts
    if (coord.ball === 1 && calc.isLegal) {
        await Prediction.updateMany(
            {
                matchId: match.matchId,
                innings: innings.inningsNumber,
                over: coord.overNumber,
                status: 'pending',
                lockedAt: null,
            },
            { $set: { lockedAt: new Date() } },
        );
    }

    // Update batting scorecard
    const existingBatCards = await BattingScorecard.find({ inningsId: innings._id }).lean();
    const nextBatPosition = (playerId) => {
        const idx = batSquad.findIndex((p) => String(p._id) === String(playerId));
        return idx >= 0 ? idx + 1 : 11;
    };

    const fielderPool = bowlSquad.filter((p) => String(p._id) !== String(bowlerDoc._id));
    const fielder = fielderPool[seq % Math.max(1, fielderPool.length)];
    const dismissalText = calc.isWicket
        ? formatDismissal(calc.wicketType, bowlerDoc.name, fielder?.name || '')
        : '';

    await BattingScorecard.findOneAndUpdate(
        { inningsId: innings._id, playerId: strikerDoc._id },
        {
            $setOnInsert: {
                matchId: match.matchId,
                teamId: innings.battingTeam,
                battingPosition: nextBatPosition(strikerDoc._id),
            },
            $set: {
                hasBatted: true,
                ...(calc.isWicket ? { isOut: true, dismissal: dismissalText, isStriker: false } : {}),
            },
            $inc: {
                runs: calc.batterRuns,
                balls: calc.batterBallFaced ? 1 : 0,
                fours: calc.isBoundaryFour ? 1 : 0,
                sixes: calc.isBoundarySix ? 1 : 0,
            },
        },
        { upsert: true },
    );

    if (nonStrikerDoc) {
        await BattingScorecard.findOneAndUpdate(
            { inningsId: innings._id, playerId: nonStrikerDoc._id },
            {
                $setOnInsert: {
                    matchId: match.matchId,
                    teamId: innings.battingTeam,
                    battingPosition: nextBatPosition(nonStrikerDoc._id),
                },
                $set: { hasBatted: true },
            },
            { upsert: true },
        );
    }

    // Update bowling scorecard
    await BowlingScorecard.findOneAndUpdate(
        { inningsId: innings._id, playerId: bowlerDoc._id },
        {
            $setOnInsert: {
                matchId: match.matchId,
                teamId: innings.bowlingTeam,
            },
            $inc: {
                legalBalls: calc.isLegal ? 1 : 0,
                runsConceded: calc.bowlerConcededRuns,
                wickets: calc.creditWicketToBowler ? 1 : 0,
                wides: calc.extraType === 'wide' ? calc.extras : 0,
                noBalls: calc.extraType === 'no-ball' ? 1 : 0,
            },
        },
        { upsert: true },
    );

    // Determine next striker, nonStriker, and bowler
    let nextStriker = strikerDoc._id;
    let nextNonStriker = nonStrikerDoc?._id || null;
    let nextBowler = bowlerDoc._id;

    if (calc.isWicket && wicketsAfter < 10) {
        const battedIds = new Set([
            ...existingBatCards.filter((c) => c.hasBatted).map((c) => String(c.playerId)),
            String(strikerDoc._id),
            nonStrikerDoc ? String(nonStrikerDoc._id) : '',
        ]);
        const nextBatter = batSquad.find((p) => !battedIds.has(String(p._id)));
        nextStriker = nextBatter?._id || nextStriker;
    } else if (calc.rotateForRuns && nextNonStriker) {
        [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
    }

    const overCompleted = calc.isLegal && legalBallsAfter % 6 === 0;
    if (overCompleted) {
        if (nextNonStriker) {
            [nextStriker, nextNonStriker] = [nextNonStriker, nextStriker];
        }
        const candidates = bowlerPool.length >= 2 ? bowlerPool : bowlSquad;
        const currIdx = candidates.findIndex((p) => String(p._id) === String(bowlerDoc._id));
        const picked = candidates[(currIdx + 1) % candidates.length];
        if (picked) nextBowler = picked._id;
    }

    // Update striker flag on batting scorecard
    await BattingScorecard.updateMany({ inningsId: innings._id }, { $set: { isStriker: false } });
    if (nextStriker) {
        await BattingScorecard.updateOne(
            { inningsId: innings._id, playerId: nextStriker },
            { $set: { isStriker: true, hasBatted: true } },
        );
    }

    // Update MatchStatistic
    await MatchStatistic.findOneAndUpdate(
        { matchId: match.matchId, inningsNumber: innings.inningsNumber },
        {
            $setOnInsert: { matchId: match.matchId, inningsNumber: innings.inningsNumber },
            $inc: {
                dotBalls: calc.isLegal && calc.totalRuns === 0 && !calc.isWicket ? 1 : 0,
                fours: calc.isBoundaryFour ? 1 : 0,
                sixes: calc.isBoundarySix ? 1 : 0,
                wickets: calc.isWicket ? 1 : 0,
                extras: calc.extras,
            },
            $set: {
                currentRunRate: calculateRunRate(totalRunsAfter, legalBallsAfter),
                lastUpdatedSeq: seq,
            },
        },
        { upsert: true },
    );

    // Check innings end
    const endReason = shouldEndInnings({
        inningsNumber: innings.inningsNumber,
        totalRuns: totalRunsAfter,
        wickets: wicketsAfter,
        legalBalls: legalBallsAfter,
        maxOvers,
        target: innings.target,
    });

    innings.totalRuns = totalRunsAfter;
    innings.wickets = wicketsAfter;
    innings.legalBalls = legalBallsAfter;
    innings.extras = {
        total: (innings.extras?.total || 0) + calc.extras,
        wides: (innings.extras?.wides || 0) + (calc.extraType === 'wide' ? calc.extras : 0),
        noBalls: (innings.extras?.noBalls || 0) + (calc.extraType === 'no-ball' ? calc.extras : 0),
        byes: (innings.extras?.byes || 0) + (calc.extraType === 'bye' ? calc.extras : 0),
        legByes: (innings.extras?.legByes || 0) + (calc.extraType === 'leg-bye' ? calc.extras : 0),
    };
    innings.striker = nextStriker;
    innings.nonStriker = nextNonStriker;
    innings.currentBowler = nextBowler;
    if (endReason) {
        innings.status = 'completed';
        innings.completedAt = new Date();
    }
    await innings.save();

    // Broadcast delivery immediately (NEVER waits on AI!)
    const ballPayload = formatBallPayload(ball, '', {
        inningsNumber: innings.inningsNumber,
        batsmanName: strikerDoc.name,
        nonStrikerName: nonStrikerDoc?.name || '',
        bowlerName: bowlerDoc.name,
    });
    await emitMatchEvent(match.matchId, 'ball:new', ballPayload);

    // Broadcast refreshed scoreboard
    const scoreboard = await getMatchScoreboard(match.matchId);
    await emitMatchEvent(match.matchId, 'scoreboard:update', scoreboard);

    // Score predictions for completed over (or partial final over if innings ended)
    if (overCompleted || endReason) {
        const overBalls = await Ball.find({ inningsId: innings._id, over: coord.over }).lean();
        const overRuns = overBalls.reduce((sum, b) => sum + b.totalRuns, 0);
        await scoreOverPredictions(match.matchId, innings.inningsNumber, coord.overNumber, overRuns);
    }

    // Handle innings transitions & match completion
    if (endReason) {
        triggerInningsSummaryAsync(match.matchId, innings._id, innings.inningsNumber, seq).catch(() => {});

        if (innings.inningsNumber === 1) {
            await Match.updateOne(
                { _id: match._id },
                { $set: { currentInnings: 2 } },
            );
            const refreshed = await Match.findById(match._id);
            await ensureActiveInnings(refreshed);
            const updatedScoreboard = await getMatchScoreboard(match.matchId);
            await emitMatchEvent(match.matchId, 'innings:changed', {
                matchId: match.matchId,
                inningsNumber: 2,
                target: totalRunsAfter + 1,
                scoreboard: updatedScoreboard,
            });
        } else {
            const firstInn = await Innings.findOne({ matchId: match.matchId, inningsNumber: 1 })
                .populate('battingTeam', 'name')
                .lean();
            const secondInn = await Innings.findOne({ matchId: match.matchId, inningsNumber: 2 })
                .populate('battingTeam', 'name')
                .lean();
            const teamA = await Team.findById(match.teamA).lean();
            const teamB = await Team.findById(match.teamB).lean();

            const resultText = computeMatchResult({
                teamAName: teamA?.name || 'Team A',
                teamBName: teamB?.name || 'Team B',
                firstInnings: {
                    totalRuns: firstInn?.totalRuns || 0,
                    battingTeamName: firstInn?.battingTeam?.name || '',
                },
                secondInnings: {
                    totalRuns: secondInn?.totalRuns || 0,
                    wickets: secondInn?.wickets || 0,
                    battingTeamName: secondInn?.battingTeam?.name || '',
                },
            });

            await Match.updateOne(
                { _id: match._id },
                {
                    $set: {
                        status: 'completed',
                        result: resultText,
                        completedAt: new Date(),
                    },
                },
            );

            const winnerTeam =
                (secondInn?.totalRuns || 0) > (firstInn?.totalRuns || 0)
                    ? secondInn?.battingTeam?._id
                    : (firstInn?.totalRuns || 0) > (secondInn?.totalRuns || 0)
                        ? firstInn?.battingTeam?._id
                        : null;

            await MatchResult.findOneAndUpdate(
                { matchId: match.matchId },
                {
                    $set: {
                        winnerTeam,
                        resultText,
                        completedAt: new Date(),
                    },
                },
                { upsert: true },
            );

            await emitMatchEvent(match.matchId, 'match:completed', {
                matchId: match.matchId,
                result: resultText,
            });
        }
    }

    // Async AI commentary — never blocks delivery fan-out!
    const commentaryFacts = {
        over: coord.over,
        ball: coord.ball,
        batsmanName: strikerDoc.name,
        bowlerName: bowlerDoc.name,
        batterRuns: calc.batterRuns,
        extras: calc.extras,
        extraType: calc.extraType,
        totalRuns: calc.totalRuns,
        isWicket: calc.isWicket,
        wicketType: calc.wicketType,
        totalRunsAfter,
        wicketsAfter,
    };

    generateBallCommentary(commentaryFacts)
        .then(async (result) => {
            const doc = await Commentary.findOneAndUpdate(
                { ballId: ball._id },
                {
                    $setOnInsert: {
                        matchId: match.matchId,
                        ballId: ball._id,
                        sequence: seq,
                        text: result.text,
                        provider: result.provider,
                        status: result.status,
                    },
                },
                { upsert: true, new: true },
            );
            await emitMatchEvent(match.matchId, 'commentary:new', {
                id: String(doc._id),
                matchId: match.matchId,
                seq,
                text: doc.text,
                provider: doc.provider,
                status: doc.status,
                ball: ballPayload,
            });
        })
        .catch((error) => {
            logger.warn('Async commentary generation failed.', {
                matchId: match.matchId,
                seq,
                message: error.message,
            });
        });

    return { ball: ballPayload, scoreboard, endReason };
}

/**
 * Resets a demo match for a brand new match cycle while PRESERVING monotonic nextBallSeq!
 */
export async function resetDemoMatchCycle(matchId) {
    const match = await Match.findOne({ matchId });
    if (!match) return null;

    // Delete innings/scorecards/stats/summaries from finished cycle but KEEP Ball seq monotonic?
    // Wait: remove old innings/scorecards and keep nextBallSeq moving upward so WS clients never see duplicate/decreasing seq!
    const oldInnings = await Innings.find({ matchId }).select('_id').lean();
    const oldInningsIds = oldInnings.map((i) => i._id);

    await Promise.all([
        Innings.deleteMany({ matchId }),
        BattingScorecard.deleteMany({ inningsId: { $in: oldInningsIds } }),
        BowlingScorecard.deleteMany({ inningsId: { $in: oldInningsIds } }),
        MatchStatistic.deleteMany({ matchId }),
        AISummary.deleteMany({ matchId }),
        MatchResult.deleteMany({ matchId }),
        Prediction.updateMany({ matchId, status: 'pending' }, { $set: { status: 'void' } }),
    ]);

    await Match.updateOne(
        { _id: match._id },
        {
            $set: {
                status: 'live',
                currentInnings: 1,
                battingTeam: match.teamA,
                bowlingTeam: match.teamB,
                result: '',
                startedAt: new Date(),
                completedAt: null,
            },
        },
    );

    const refreshed = await Match.findById(match._id);
    await ensureActiveInnings(refreshed);
    const scoreboard = await getMatchScoreboard(matchId);
    await emitMatchEvent(matchId, 'match:reset', { matchId, scoreboard });
    return scoreboard;
}
