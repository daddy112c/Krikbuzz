export const PREDICTION_BUCKETS = ['0-5', '6-10', '11+'];

/**
 * Formats legal deliveries into standard cricket over notation (e.g., 7 -> "1.1", 6 -> "1.0").
 * Never uses decimal-over arithmetic.
 */
export function formatOvers(legalBalls = 0) {
    const safeBalls = Math.max(0, Math.floor(Number(legalBalls) || 0));
    const completedOvers = Math.floor(safeBalls / 6);
    const ballsInOver = safeBalls % 6;
    return `${completedOvers}.${ballsInOver}`;
}

/**
 * Calculates run rate strictly from legal deliveries: (runs * 6) / legalBalls.
 */
export function calculateRunRate(runs = 0, legalBalls = 0) {
    const safeBalls = Math.max(0, Number(legalBalls) || 0);
    if (safeBalls === 0) return 0;
    return Number(((runs * 6) / safeBalls).toFixed(2));
}

export function calculateRequiredRunRate(target, currentRuns, legalBallsBowled, maxOvers) {
    if (!target || !maxOvers) return null;
    const totalBallsAllowed = maxOvers * 6;
    const ballsRemaining = Math.max(0, totalBallsAllowed - legalBallsBowled);
    const runsNeeded = Math.max(0, target - currentRuns);
    if (runsNeeded === 0) return 0;
    if (ballsRemaining === 0) return null;
    return Number(((runsNeeded * 6) / ballsRemaining).toFixed(2));
}

export function calculateStrikeRate(runs = 0, balls = 0) {
    if (!balls || balls <= 0) return 0;
    return Number(((runs * 100) / balls).toFixed(2));
}

export function calculateEconomy(runsConceded = 0, legalBalls = 0) {
    if (!legalBalls || legalBalls <= 0) return 0;
    return Number(((runsConceded * 6) / legalBalls).toFixed(2));
}

export function isLegalDelivery(extraType = 'none') {
    return extraType !== 'wide' && extraType !== 'no-ball';
}

/**
 * Determines which over/ball coordinate a new delivery belongs to based on legalBalls already bowled.
 * `over` is 0-indexed internally for Ball records (matching Ball schema min: 0);
 * overNumber (1-indexed) is `over + 1` for predictions and display.
 */
export function getDeliveryCoordinate(legalBallsBefore = 0) {
    const safe = Math.max(0, Math.floor(Number(legalBallsBefore) || 0));
    return {
        over: Math.floor(safe / 6),
        overNumber: Math.floor(safe / 6) + 1,
        ball: (safe % 6) + 1,
    };
}

/**
 * Validates and computes exact run breakdown for a single delivery.
 */
export function computeDelivery(input = {}) {
    const extraType = input.extraType || 'none';
    const legal = isLegalDelivery(extraType);
    const isWicket = Boolean(input.isWicket);
    const wicketType = isWicket ? input.wicketType || 'caught' : 'none';

    let batterRuns = Math.max(0, Math.floor(Number(input.batterRuns) || 0));
    let extras = Math.max(0, Math.floor(Number(input.extras) || 0));

    if (extraType === 'wide') {
        batterRuns = 0;
        if (extras < 1) extras = 1;
    } else if (extraType === 'no-ball') {
        if (extras < 1) extras = 1;
    } else if (extraType === 'bye' || extraType === 'leg-bye') {
        batterRuns = 0;
        if (extras < 1) extras = 1;
    } else {
        extras = 0;
    }

    const totalRuns = batterRuns + extras;
    const batterBallFaced = extraType !== 'wide';
    const bowlerConcededRuns =
        extraType === 'bye' || extraType === 'leg-bye' ? 0 : totalRuns;
    const creditWicketToBowler =
        isWicket && !['run-out', 'other'].includes(wicketType);

    // Strike rotates on odd batter runs (or odd bye/leg-bye runs), and flips again at over end.
    const runningRuns = extraType === 'wide' ? Math.max(0, extras - 1) : extraType === 'no-ball' ? batterRuns : totalRuns;
    const rotateForRuns = runningRuns % 2 === 1;

    return {
        extraType,
        isLegal: legal,
        batterRuns,
        extras,
        totalRuns,
        batterBallFaced,
        bowlerConcededRuns,
        isWicket,
        wicketType,
        creditWicketToBowler,
        rotateForRuns,
        isBoundaryFour: batterRuns === 4,
        isBoundarySix: batterRuns === 6,
    };
}

/**
 * Classifies total runs scored in an over (including extras) into a prediction bucket.
 */
export function getRunsBucket(runsInOver = 0) {
    const safe = Math.max(0, Number(runsInOver) || 0);
    if (safe <= 5) return '0-5';
    if (safe <= 10) return '6-10';
    return '11+';
}

/**
 * Scores a fan prediction: 10 exact, 3 adjacent bucket, 0 non-adjacent.
 */
export function scorePrediction(predictedBucket, actualRunsInOver) {
    const actualBucket = getRunsBucket(actualRunsInOver);
    const predictedIndex = PREDICTION_BUCKETS.indexOf(predictedBucket);
    const actualIndex = PREDICTION_BUCKETS.indexOf(actualBucket);

    if (predictedIndex === -1) {
        return { actualBucket, points: 0 };
    }

    const distance = Math.abs(predictedIndex - actualIndex);
    const points = distance === 0 ? 10 : distance === 1 ? 3 : 0;

    return { actualBucket, points };
}

/**
 * Formats a concise dismissal string for batting scorecards.
 */
export function formatDismissal(wicketType, bowlerName, fielderName = '') {
    switch (wicketType) {
        case 'bowled':
            return `b ${bowlerName}`;
        case 'lbw':
            return `lbw b ${bowlerName}`;
        case 'caught':
            return fielderName ? `c ${fielderName} b ${bowlerName}` : `c sub b ${bowlerName}`;
        case 'caught-and-bowled':
            return `c & b ${bowlerName}`;
        case 'stumped':
            return `st wk b ${bowlerName}`;
        case 'run-out':
            return fielderName ? `run out (${fielderName})` : 'run out';
        case 'hit-wicket':
            return `hit wkt b ${bowlerName}`;
        default:
            return `out b ${bowlerName}`;
    }
}

/**
 * Formats short ball pill text for over strip (e.g. "W", "6", "4", "1Wd", "0", "2Lb").
 */
export function formatBallOutcome(ball) {
    if (ball.isWicket) return 'W';
    if (ball.extraType === 'wide') return ball.extras > 1 ? `${ball.extras}Wd` : 'Wd';
    if (ball.extraType === 'no-ball') return ball.batterRuns > 0 ? `${ball.batterRuns}Nb` : 'Nb';
    if (ball.extraType === 'bye') return `${ball.extras}B`;
    if (ball.extraType === 'leg-bye') return `${ball.extras}Lb`;
    return String(ball.batterRuns ?? ball.totalRuns ?? 0);
}

/**
 * Determines whether an innings should finish based on wickets, overs, or target chase.
 */
export function shouldEndInnings({ inningsNumber, totalRuns, wickets, legalBalls, maxOvers, target }) {
    if (wickets >= 10) return 'all-out';
    if (inningsNumber === 2 && target && totalRuns >= target) return 'target-chased';
    if (maxOvers && legalBalls >= maxOvers * 6) return 'overs-completed';
    return null;
}

/**
 * Computes final human-readable match result from innings 1 and 2 totals.
 */
export function computeMatchResult({ teamAName, teamBName, firstInnings, secondInnings }) {
    const firstRuns = firstInnings?.totalRuns ?? 0;
    const secondRuns = secondInnings?.totalRuns ?? 0;
    const secondWickets = secondInnings?.wickets ?? 0;
    const battingFirst = firstInnings?.battingTeamName || teamAName;
    const battingSecond = secondInnings?.battingTeamName || teamBName;

    if (secondRuns > firstRuns) {
        const wicketsLeft = Math.max(1, 10 - secondWickets);
        return `${battingSecond} won by ${wicketsLeft} wicket${wicketsLeft === 1 ? '' : 's'}`;
    }
    if (firstRuns > secondRuns) {
        const margin = firstRuns - secondRuns;
        return `${battingFirst} won by ${margin} run${margin === 1 ? '' : 's'}`;
    }
    return 'Match tied';
}

/**
 * Pure helper to fold an array of ball records into an exact innings snapshot (useful for unit tests & verification).
 */
export function replayInningsFromBalls(balls = []) {
    let totalRuns = 0;
    let wickets = 0;
    let legalBalls = 0;
    const extras = { total: 0, wides: 0, noBalls: 0, byes: 0, legByes: 0 };

    for (const ball of balls) {
        const calc = computeDelivery(ball);
        totalRuns += calc.totalRuns;
        if (calc.isLegal) legalBalls += 1;
        if (calc.isWicket) wickets += 1;
        extras.total += calc.extras;
        if (calc.extraType === 'wide') extras.wides += calc.extras;
        if (calc.extraType === 'no-ball') extras.noBalls += calc.extras;
        if (calc.extraType === 'bye') extras.byes += calc.extras;
        if (calc.extraType === 'leg-bye') extras.legByes += calc.extras;
    }

    return {
        totalRuns,
        wickets,
        legalBalls,
        overs: formatOvers(legalBalls),
        runRate: calculateRunRate(totalRuns, legalBalls),
        extras,
    };
}
