import { describe, expect, it } from 'vitest';
import {
    UNAVAILABLE_MESSAGE,
    answerFromFactsDeterministically,
    buildFallbackCommentary,
    verifyGroundedNumbers,
} from '../src/modules/ai/aiService.js';
import { deterministicModerate } from '../src/modules/chat/chatModeration.js';

const sampleFacts = {
    match: {
        teamA: 'Mumbai Falcons',
        teamB: 'Chennai Kingsmen',
        status: 'live',
        result: '',
    },
    currentInnings: {
        inningsNumber: 1,
        battingTeam: 'Mumbai Falcons',
        bowlingTeam: 'Chennai Kingsmen',
        totalRuns: 52,
        wickets: 1,
        overs: '3.2',
        runRate: 15.6,
        requiredRunRate: null,
        target: null,
        extras: { total: 3, wides: 2, noBalls: 1, byes: 0, legByes: 0 },
    },
    batting: [
        { name: 'Aarav Deshmukh', team: 'MFL', runs: 31, balls: 12, fours: 3, sixes: 2, strikeRate: 258.33, isOut: false, isStriker: true },
        { name: 'Vihaan Iyer', team: 'MFL', runs: 18, balls: 9, fours: 2, sixes: 1, strikeRate: 200, isOut: false, isStriker: false },
    ],
    bowling: [
        { name: 'Karan Rathore', team: 'CHK', overs: '2.0', legalBalls: 12, runsConceded: 22, wickets: 1, economy: 11.0 },
    ],
    recentBalls: [
        { seq: 20, over: 3, ball: 2, totalRuns: 4, isWicket: false, outcome: '4' },
        { seq: 19, over: 3, ball: 1, totalRuns: 1, isWicket: false, outcome: '1' },
    ],
};

describe('AI grounding and moderation guardrails', () => {
    it('answers top scorer, wickets, run rate, and extras deterministically', () => {
        expect(answerFromFactsDeterministically('Who is the top scorer?', sampleFacts)).toContain('Aarav Deshmukh');
        expect(answerFromFactsDeterministically('Who is the top scorer?', sampleFacts)).toContain('31 runs');
        expect(answerFromFactsDeterministically('Which bowler has the most wickets?', sampleFacts)).toContain('Karan Rathore');
        expect(answerFromFactsDeterministically('What is the current run rate?', sampleFacts)).toContain('15.6');
        expect(answerFromFactsDeterministically('How many wickets have fallen?', sampleFacts)).toContain('1 wicket');
        expect(answerFromFactsDeterministically('How many extras?', sampleFacts)).toContain('total 3');
    });

    it('refuses out-of-scope or unsupported questions without hallucinating', () => {
        expect(answerFromFactsDeterministically('What is the weather forecast?', sampleFacts)).toBe(UNAVAILABLE_MESSAGE);
        expect(answerFromFactsDeterministically('What is Virat Kohli salary?', sampleFacts)).toBe(UNAVAILABLE_MESSAGE);
        expect(answerFromFactsDeterministically('Who will win tomorrow?', sampleFacts)).toBe(UNAVAILABLE_MESSAGE);
    });

    it('detects hallucinated numbers via verifyGroundedNumbers', () => {
        expect(verifyGroundedNumbers('Aarav scored 31 runs off 12 balls.', sampleFacts)).toBe(true);
        expect(verifyGroundedNumbers('Aarav scored 99 runs off 12 balls.', sampleFacts)).toBe(false);
    });

    it('builds grounded fallback commentary for boundaries and wickets', () => {
        const sixLine = buildFallbackCommentary({
            over: 0,
            ball: 3,
            batsmanName: 'Aarav',
            bowlerName: 'Karan',
            batterRuns: 6,
            isWicket: false,
            extraType: 'none',
            totalRunsAfter: 11,
            wicketsAfter: 0,
        });
        expect(sixLine).toContain('SIX!');
        expect(sixLine).toContain('11/0');

        const wktLine = buildFallbackCommentary({
            over: 1,
            ball: 2,
            batsmanName: 'Vihaan',
            bowlerName: 'Karan',
            batterRuns: 0,
            isWicket: true,
            wicketType: 'bowled',
            extraType: 'none',
            totalRunsAfter: 15,
            wicketsAfter: 1,
        });
        expect(wktLine).toContain('WICKET!');
        expect(wktLine).toContain('bowled');
    });

    it('blocks abusive chat messages and allows normal cricket banter', () => {
        expect(deterministicModerate('What a massive six by Aarav!').allowed).toBe(true);
        expect(deterministicModerate('go die you asshole').allowed).toBe(false);
        expect(deterministicModerate('free money buy crypto now').allowed).toBe(false);
    });
});
