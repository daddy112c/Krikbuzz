import bcrypt from 'bcrypt';
import { Team } from '../../models/Team.js';
import { Player } from '../../models/Player.js';
import { Match } from '../../models/Match.js';
import { Innings } from '../../models/Innings.js';
import { Ball } from '../../models/Ball.js';
import { Commentary } from '../../models/Commentary.js';
import { BattingScorecard } from '../../models/BattingScorecard.js';
import { BowlingScorecard } from '../../models/BowlingScorecard.js';
import { MatchStatistic } from '../../models/MatchStatistic.js';
import { MatchResult } from '../../models/MatchResult.js';
import { User } from '../../models/User.js';
import { ChatMessage } from '../../models/ChatMessage.js';
import { Prediction } from '../../models/Prediction.js';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { ensureActiveInnings, recordDelivery } from '../matches/match.service.js';

export const DEMO_TEAMS = [
    { name: 'Mumbai Falcons', shortName: 'MFL', badge: 'MF', primaryColor: '#16C784', description: 'Aggressive coastal T20 powerhouse known for fearless top-order starts.' },
    { name: 'Chennai Kingsmen', shortName: 'CHK', badge: 'CK', primaryColor: '#F5B942', description: 'Composed tactical side built around spin control and calm finishes.' },
    { name: 'Delhi Strikers', shortName: 'DLS', badge: 'DS', primaryColor: '#3B82F6', description: 'High-pace attack paired with explosive middle-order stroke makers.' },
    { name: 'Bengaluru Blazers', shortName: 'BBL', badge: 'BB', primaryColor: '#FF5D65', description: 'Boundary-heavy outfit thriving on brisk batting decks.' },
    { name: 'Kolkata Warriors', shortName: 'KTW', badge: 'KW', primaryColor: '#A855F7', description: 'Mystery spin specialists with deep all-rounder flexibility.' },
    { name: 'Hyderabad Hawks', shortName: 'HYH', badge: 'HH', primaryColor: '#FB923C', description: 'Relentless death bowlers and dynamic powerplay hitters.' },
    { name: 'Punjab Panthers', shortName: 'PBP', badge: 'PP', primaryColor: '#EC4899', description: 'Unpredictable entertainers capable of huge totals.' },
    { name: 'Rajasthan Royals XI', shortName: 'RRX', badge: 'RR', primaryColor: '#38BDF8', description: 'Youthful franchise blending classical technique with daring innovation.' },
];

const FIRST_NAMES = [
    'Aarav', 'Vihaan', 'Kabir', 'Rohan', 'Aditya', 'Siddharth', 'Karan', 'Arjun',
    'Ishaan', 'Dev', 'Nikhil', 'Pranav', 'Raghav', 'Varun', 'Harsh', 'Manav',
    'Aniket', 'Tushar', 'Yash', 'Vikram', 'Samir', 'Kunal', 'Zain', 'Surya',
];

const LAST_NAMES = [
    'Deshmukh', 'Iyer', 'Verma', 'Rathore', 'Patel', 'Nair', 'Menon', 'Kulkarni',
    'Bhatia', 'Chawla', 'Shinde', 'Gowda', 'Reddy', 'Gill', 'Bhatt', 'Tiwari',
    'Joshi', 'Malhotra', 'Mehta', 'Sengupta', 'Kamble', 'Shetty', 'Chauhan', 'Das',
];

function buildSquad(teamIndex, teamId) {
    const roles = [
        'batter', 'wicketkeeper', 'batter', 'batter', 'all-rounder',
        'all-rounder', 'all-rounder', 'bowler', 'bowler', 'bowler', 'bowler',
    ];
    const styles = ['right-arm fast', 'left-arm spin', 'leg-spin', 'right-arm medium', 'off-spin'];

    return roles.map((role, idx) => {
        const f = FIRST_NAMES[(teamIndex * 3 + idx * 5) % FIRST_NAMES.length];
        const l = LAST_NAMES[(teamIndex * 7 + idx * 3) % LAST_NAMES.length];
        const fullName = `${f} ${l}`;
        return {
            name: fullName,
            shortName: `${f[0]}. ${l}`,
            teamId,
            role,
            battingStyle: idx % 3 === 1 ? 'left-hand' : 'right-hand',
            bowlingStyle: role === 'bowler' || role === 'all-rounder' ? styles[(teamIndex + idx) % styles.length] : '',
            battingPosition: idx + 1,
            isDemoPlayer: true,
        };
    });
}

const DEMO_USERS = [
    { name: 'Riya Sharma', username: 'riya_cricket', email: 'riya@demo.krikbuzz.local', totalPoints: 186, correctPredictions: 14 },
    { name: 'Kabir Mehta', username: 'kabir_sixes', email: 'kabir@demo.krikbuzz.local', totalPoints: 172, correctPredictions: 13 },
    { name: 'Ananya Rao', username: 'ananya_stats', email: 'ananya@demo.krikbuzz.local', totalPoints: 164, correctPredictions: 12 },
    { name: 'Vikram Nair', username: 'vikram_yorker', email: 'vikram@demo.krikbuzz.local', totalPoints: 151, correctPredictions: 11 },
    { name: 'Sneha Kulkarni', username: 'sneha_coverdrive', email: 'sneha@demo.krikbuzz.local', totalPoints: 139, correctPredictions: 10 },
    { name: 'Arjun Verma', username: 'arjun_powerplay', email: 'arjun@demo.krikbuzz.local', totalPoints: 126, correctPredictions: 9 },
    { name: 'Pooja Iyer', username: 'pooja_spin', email: 'pooja@demo.krikbuzz.local', totalPoints: 118, correctPredictions: 8 },
    { name: 'Siddharth Gill', username: 'sid_finisher', email: 'sid@demo.krikbuzz.local', totalPoints: 104, correctPredictions: 7 },
    { name: 'Meera Joshi', username: 'meera_matchday', email: 'meera@demo.krikbuzz.local', totalPoints: 92, correctPredictions: 6 },
    { name: 'Dev Patel', username: 'dev_boundary', email: 'dev@demo.krikbuzz.local', totalPoints: 81, correctPredictions: 5 },
];

const DEMO_CHAT = [
    'Welcome to the Krikbuzz Live demo stadium! Who wins this clash?',
    'Powerplay is flying already — going with 11+ for the next over!',
    'That bowling attack looks razor sharp under the floodlights.',
    'Falcons openers always come out swinging in the first three overs.',
    'Drop your predictions before the next over locks!',
    'AI commentary on every single ball feels super crisp.',
    'My money (points only!) is on a tight 6-10 over right here.',
    'Let us see who tops the leaderboard by the end of the chase!',
];

export async function seedDemoDatabase() {
    // 1. Seed 8 fictional teams
    const teamMap = new Map();
    for (const def of DEMO_TEAMS) {
        const team = await Team.findOneAndUpdate(
            { shortName: def.shortName },
            { $setOnInsert: { ...def, isDemoTeam: true } },
            { upsert: true, new: true },
        );
        teamMap.set(def.shortName, team);
    }

    // 2. Seed 88 fictional players (11 per team)
    let teamIndex = 0;
    for (const def of DEMO_TEAMS) {
        const team = teamMap.get(def.shortName);
        const existingCount = await Player.countDocuments({ teamId: team._id });
        if (existingCount === 0) {
            await Player.insertMany(buildSquad(teamIndex, team._id));
        }
        teamIndex += 1;
    }

    // 3. Seed demo admin if configured via env (never hardcoded secrets)
    if (env.admin.email && env.admin.password) {
        const existingAdmin = await User.findOne({ email: env.admin.email.toLowerCase() });
        if (!existingAdmin) {
            const passwordHash = await bcrypt.hash(env.admin.password, env.bcryptRounds);
            await User.create({
                name: env.admin.name,
                username: env.admin.username,
                email: env.admin.email.toLowerCase(),
                passwordHash,
                role: 'admin',
                avatar: 'AD',
            });
            logger.info('Provisioned admin account from environment variables.');
        }
    }

    // 4. Seed 10 demo leaderboard users (non-loginable random hash unless explicitly reset)
    const demoUserDocs = [];
    const placeholderHash = await bcrypt.hash('DemoFan!2026#' + Date.now(), 10);
    for (const u of DEMO_USERS) {
        const initials = u.name
            .split(' ')
            .map((p) => p[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
        const doc = await User.findOneAndUpdate(
            { email: u.email },
            {
                $setOnInsert: {
                    name: u.name,
                    username: u.username,
                    email: u.email,
                    passwordHash: placeholderHash,
                    role: 'fan',
                    avatar: initials,
                    totalPoints: u.totalPoints,
                    correctPredictions: u.correctPredictions,
                },
            },
            { upsert: true, new: true },
        );
        demoUserDocs.push(doc);
    }

    const now = Date.now();
    const hour = 60 * 60 * 1000;
    const MFL = teamMap.get('MFL');
    const CHK = teamMap.get('CHK');
    const DLS = teamMap.get('DLS');
    const BBL = teamMap.get('BBL');
    const KTW = teamMap.get('KTW');
    const HYH = teamMap.get('HYH');
    const PBP = teamMap.get('PBP');
    const RRX = teamMap.get('RRX');

    // 5. Always-live demo match (id: "demo")
    const demoMatch = await Match.findOneAndUpdate(
        { matchId: env.demoMatchId },
        {
            $setOnInsert: {
                matchId: env.demoMatchId,
                tournament: 'Krikbuzz Premier Cup (Demo)',
                teamA: MFL._id,
                teamB: CHK._id,
                venue: 'Marine Bay Arena, Mumbai (Simulated)',
                scheduledAt: new Date(now - 30 * 60 * 1000),
                status: 'live',
                currentInnings: 1,
                battingTeam: MFL._id,
                bowlingTeam: CHK._id,
                startedAt: new Date(now - 10 * 60 * 1000),
                nextBallSeq: 1,
                isDemoMatch: true,
            },
        },
        { upsert: true, new: true },
    );

    await ensureActiveInnings(demoMatch);

    // 6. Seed 3 upcoming matches
    const upcomingDefs = [
        { matchId: 'ipl-sim-102', tournament: 'Krikbuzz Premier Cup (Demo)', teamA: DLS._id, teamB: BBL._id, venue: 'Capital Dome, New Delhi', scheduledAt: new Date(now + 4 * hour) },
        { matchId: 'ipl-sim-103', tournament: 'Krikbuzz Premier Cup (Demo)', teamA: KTW._id, teamB: HYH._id, venue: 'Eastern Gardens Stadium, Kolkata', scheduledAt: new Date(now + 24 * hour) },
        { matchId: 'chl-sim-201', tournament: 'Champions T20 Shield (Demo)', teamA: PBP._id, teamB: RRX._id, venue: 'Northern Lights Oval, Mohali', scheduledAt: new Date(now + 48 * hour) },
    ];
    for (const def of upcomingDefs) {
        await Match.findOneAndUpdate(
            { matchId: def.matchId },
            { $setOnInsert: { ...def, status: 'scheduled', isDemoMatch: true } },
            { upsert: true },
        );
    }

    // 7. Seed 2 completed matches with realistic final scores
    const completedDefs = [
        {
            matchId: 'chl-sim-098',
            tournament: 'Champions T20 Shield (Demo)',
            teamA: BBL._id,
            teamB: KTW._id,
            venue: 'Garden City Park, Bengaluru',
            scheduledAt: new Date(now - 24 * hour),
            inn1: { runs: 184, wickets: 6, legalBalls: 120 },
            inn2: { runs: 179, wickets: 8, legalBalls: 120 },
            result: 'Bengaluru Blazers won by 5 runs',
            winner: BBL._id,
        },
        {
            matchId: 'chl-sim-099',
            tournament: 'Krikbuzz Premier Cup (Demo)',
            teamA: HYH._id,
            teamB: RRX._id,
            venue: 'Deccan Ring Arena, Hyderabad',
            scheduledAt: new Date(now - 48 * hour),
            inn1: { runs: 162, wickets: 7, legalBalls: 120 },
            inn2: { runs: 165, wickets: 4, legalBalls: 112 },
            result: 'Rajasthan Royals XI won by 6 wickets',
            winner: RRX._id,
        },
    ];

    for (const def of completedDefs) {
        const exists = await Match.findOne({ matchId: def.matchId });
        if (exists) continue;
        await Match.create({
            matchId: def.matchId,
            tournament: def.tournament,
            teamA: def.teamA,
            teamB: def.teamB,
            venue: def.venue,
            scheduledAt: def.scheduledAt,
            status: 'completed',
            currentInnings: 2,
            battingTeam: def.teamB,
            bowlingTeam: def.teamA,
            result: def.result,
            startedAt: def.scheduledAt,
            completedAt: new Date(def.scheduledAt.getTime() + 3 * hour),
            isDemoMatch: true,
        });
        await Innings.insertMany([
            {
                matchId: def.matchId,
                inningsNumber: 1,
                battingTeam: def.teamA,
                bowlingTeam: def.teamB,
                totalRuns: def.inn1.runs,
                wickets: def.inn1.wickets,
                legalBalls: def.inn1.legalBalls,
                status: 'completed',
                startedAt: def.scheduledAt,
                completedAt: new Date(def.scheduledAt.getTime() + 1.5 * hour),
            },
            {
                matchId: def.matchId,
                inningsNumber: 2,
                battingTeam: def.teamB,
                bowlingTeam: def.teamA,
                totalRuns: def.inn2.runs,
                wickets: def.inn2.wickets,
                legalBalls: def.inn2.legalBalls,
                target: def.inn1.runs + 1,
                status: 'completed',
                startedAt: new Date(def.scheduledAt.getTime() + 1.5 * hour),
                completedAt: new Date(def.scheduledAt.getTime() + 3 * hour),
            },
        ]);
        await MatchResult.create({
            matchId: def.matchId,
            winnerTeam: def.winner,
            resultText: def.result,
            completedAt: new Date(def.scheduledAt.getTime() + 3 * hour),
        });
    }

    // 8. Seed initial demo chat messages
    const chatCount = await ChatMessage.countDocuments({ matchId: env.demoMatchId });
    if (chatCount === 0 && demoUserDocs.length) {
        const docs = DEMO_CHAT.map((text, idx) => ({
            matchId: env.demoMatchId,
            userId: demoUserDocs[idx % demoUserDocs.length]._id,
            username: demoUserDocs[idx % demoUserDocs.length].username,
            avatar: demoUserDocs[idx % demoUserDocs.length].avatar,
            text,
            moderationStatus: 'approved',
            createdAt: new Date(now - (DEMO_CHAT.length - idx) * 60000),
        }));
        await ChatMessage.insertMany(docs);
    }

    // 9. Seed sample scored predictions so match leaderboard isn't empty on fresh boot
    const predCount = await Prediction.countDocuments({ matchId: env.demoMatchId });
    if (predCount === 0 && demoUserDocs.length) {
        const buckets = ['0-5', '6-10', '11+'];
        const seedPreds = demoUserDocs.slice(0, 6).map((user, idx) => ({
            matchId: env.demoMatchId,
            userId: user._id,
            innings: 1,
            over: 1,
            bucket: buckets[idx % 3],
            actualBucket: '6-10',
            points: buckets[idx % 3] === '6-10' ? 10 : 3,
            status: 'scored',
            scoredAt: new Date(now - 5 * 60000),
        }));
        await Prediction.insertMany(seedPreds);
    }

    // 10. Pre-seed 3 balls on demo match if empty so first visit shows live scorecard immediately
    const existingBalls = await Ball.countDocuments({ matchId: env.demoMatchId });
    if (existingBalls === 0) {
        await recordDelivery(env.demoMatchId, { batterRuns: 4, extraType: 'none' });
        await recordDelivery(env.demoMatchId, { batterRuns: 1, extraType: 'none' });
        await recordDelivery(env.demoMatchId, { batterRuns: 6, extraType: 'none' });
    }

    // Ensure no unused import lint warnings
    void Commentary;
    void BattingScorecard;
    void BowlingScorecard;
    void MatchStatistic;

    logger.info('Demo database seed complete.', {
        teams: DEMO_TEAMS.length,
        demoMatchId: env.demoMatchId,
    });
}
