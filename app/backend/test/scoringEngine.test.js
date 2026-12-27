import { describe, expect, it } from 'vitest';
import {
    calculateEconomy,
    calculateRequiredRunRate,
    calculateRunRate,
    calculateStrikeRate,
    computeDelivery,
    computeMatchResult,
    formatBallOutcome,
    formatOvers,
    getDeliveryCoordinate,
    getRunsBucket,
    replayInningsFromBalls,
    scorePrediction,
    shouldEndInnings,
} from '../src/modules/cricket/scoringEngine.js';

describe('Cricket scoring engine', () => {
    it('formats legal balls into cricket over notation without decimal math', () => {
        expect(formatOvers(0)).toBe('0.0');
        expect(formatOvers(1)).toBe('0.1');
        expect(formatOvers(5)).toBe('0.5');
        expect(formatOvers(6)).toBe('1.0');
        expect(formatOvers(7)).toBe('1.1');
        expect(formatOvers(120)).toBe('20.0');
    });

    it('computes run rate from legal deliveries only', () => {
        expect(calculateRunRate(0, 0)).toBe(0);
        expect(calculateRunRate(12, 6)).toBe(12);
        expect(calculateRunRate(9, 6)).toBe(9);
        expect(calculateRunRate(45, 30)).toBe(9);
        expect(calculateRunRate(10, 3)).toBe(20);
    });

    it('calculates required run rate, strike rate, and economy accurately', () => {
        expect(calculateRequiredRunRate(101, 50, 60, 20)).toBe(5.1);
        expect(calculateRequiredRunRate(50, 50, 30, 5)).toBe(0);
        expect(calculateStrikeRate(36, 20)).toBe(180);
        expect(calculateEconomy(24, 18)).toBe(8);
    });

    it('treats wides and no-balls as illegal deliveries and byes/leg-byes as legal', () => {
        const wide = computeDelivery({ extraType: 'wide', batterRuns: 4, extras: 1 });
        expect(wide.isLegal).toBe(false);
        expect(wide.batterRuns).toBe(0);
        expect(wide.extras).toBe(1);
        expect(wide.totalRuns).toBe(1);
        expect(wide.batterBallFaced).toBe(false);

        const nb = computeDelivery({ extraType: 'no-ball', batterRuns: 4, extras: 1 });
        expect(nb.isLegal).toBe(false);
        expect(nb.totalRuns).toBe(5);
        expect(nb.batterBallFaced).toBe(true);

        const bye = computeDelivery({ extraType: 'bye', extras: 2 });
        expect(bye.isLegal).toBe(true);
        expect(bye.bowlerConcededRuns).toBe(0);
        expect(bye.totalRuns).toBe(2);

        const lb = computeDelivery({ extraType: 'leg-bye', extras: 1 });
        expect(lb.isLegal).toBe(true);
        expect(lb.bowlerConcededRuns).toBe(0);
    });

    it('handles strike rotation on odd runs and wickets properly', () => {
        expect(computeDelivery({ batterRuns: 1 }).rotateForRuns).toBe(true);
        expect(computeDelivery({ batterRuns: 2 }).rotateForRuns).toBe(false);
        expect(computeDelivery({ batterRuns: 3 }).rotateForRuns).toBe(true);
        const runOut = computeDelivery({ isWicket: true, wicketType: 'run-out' });
        expect(runOut.creditWicketToBowler).toBe(false);
        const bowled = computeDelivery({ isWicket: true, wicketType: 'bowled' });
        expect(bowled.creditWicketToBowler).toBe(true);
    });

    it('replays a mixed over with extras and wickets accurately', () => {
        const balls = [
            { batterRuns: 0 },
            { batterRuns: 4 },
            { extraType: 'wide', extras: 1 },
            { batterRuns: 6 },
            { extraType: 'no-ball', batterRuns: 1, extras: 1 },
            { isWicket: true, wicketType: 'caught' },
            { extraType: 'leg-bye', extras: 1 },
            { batterRuns: 2 },
        ];
        const snapshot = replayInningsFromBalls(balls);
        expect(snapshot.totalRuns).toBe(16);
        expect(snapshot.wickets).toBe(1);
        expect(snapshot.legalBalls).toBe(6);
        expect(snapshot.overs).toBe('1.0');
        expect(snapshot.extras.wides).toBe(1);
        expect(snapshot.extras.noBalls).toBe(1);
        expect(snapshot.extras.legByes).toBe(1);
        expect(snapshot.runRate).toBe(16);
    });

    it('maps prediction buckets and scores 10 exact / 3 adjacent / 0 otherwise', () => {
        expect(getRunsBucket(0)).toBe('0-5');
        expect(getRunsBucket(5)).toBe('0-5');
        expect(getRunsBucket(6)).toBe('6-10');
        expect(getRunsBucket(10)).toBe('6-10');
        expect(getRunsBucket(11)).toBe('11+');

        expect(scorePrediction('0-5', 4)).toEqual({ actualBucket: '0-5', points: 10 });
        expect(scorePrediction('0-5', 8)).toEqual({ actualBucket: '6-10', points: 3 });
        expect(scorePrediction('0-5', 14)).toEqual({ actualBucket: '11+', points: 0 });
        expect(scorePrediction('6-10', 12)).toEqual({ actualBucket: '11+', points: 3 });
        expect(scorePrediction('11+', 15)).toEqual({ actualBucket: '11+', points: 10 });
    });

    it('detects innings end conditions and formats ball outcomes', () => {
        expect(shouldEndInnings({ inningsNumber: 1, totalRuns: 80, wickets: 10, legalBalls: 20, maxOvers: 5 })).toBe('all-out');
        expect(shouldEndInnings({ inningsNumber: 2, totalRuns: 60, wickets: 2, legalBalls: 18, maxOvers: 5, target: 60 })).toBe('target-chased');
        expect(shouldEndInnings({ inningsNumber: 1, totalRuns: 55, wickets: 3, legalBalls: 30, maxOvers: 5 })).toBe('overs-completed');
        expect(shouldEndInnings({ inningsNumber: 1, totalRuns: 40, wickets: 2, legalBalls: 18, maxOvers: 5 })).toBeNull();
        expect(formatBallOutcome({ isWicket: true })).toBe('W');
        expect(formatBallOutcome({ extraType: 'wide', extras: 1 })).toBe('Wd');
        expect(formatBallOutcome({ batterRuns: 6 })).toBe('6');
        expect(getDeliveryCoordinate(6)).toEqual({ over: 1, overNumber: 2, ball: 1 });
        expect(
            computeMatchResult({
                teamAName: 'MFL',
                teamBName: 'CHK',
                firstInnings: { totalRuns: 70, battingTeamName: 'MFL' },
                secondInnings: { totalRuns: 72, wickets: 3, battingTeamName: 'CHK' },
            }),
        ).toBe('CHK won by 7 wickets');
    });
});
