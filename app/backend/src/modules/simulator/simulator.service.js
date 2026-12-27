import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { Match } from '../../models/Match.js';
import { getRedisClient, isRedisReady } from '../../redis/redisClient.js';
import { recordDelivery, resetDemoMatchCycle } from '../matches/match.service.js';

const LOCK_KEY = 'krikbuzz:simulator:lock';
const INSTANCE_ID = `sim_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;

let timer = null;
let paused = false;
let ticks = 0;
let lastBallAt = null;
let lastError = null;
let running = false;
let cycleResetPending = false;

const OUTCOME_WEIGHTS = [
    { weight: 28, delivery: { batterRuns: 0, extraType: 'none' } },
    { weight: 30, delivery: { batterRuns: 1, extraType: 'none' } },
    { weight: 12, delivery: { batterRuns: 2, extraType: 'none' } },
    { weight: 2, delivery: { batterRuns: 3, extraType: 'none' } },
    { weight: 11, delivery: { batterRuns: 4, extraType: 'none' } },
    { weight: 5, delivery: { batterRuns: 6, extraType: 'none' } },
    { weight: 4, delivery: { batterRuns: 0, extraType: 'none', isWicket: true, wicketType: 'caught' } },
    { weight: 2, delivery: { batterRuns: 0, extraType: 'none', isWicket: true, wicketType: 'bowled' } },
    { weight: 1, delivery: { batterRuns: 0, extraType: 'none', isWicket: true, wicketType: 'lbw' } },
    { weight: 3, delivery: { batterRuns: 0, extras: 1, extraType: 'wide' } },
    { weight: 1, delivery: { batterRuns: 1, extras: 1, extraType: 'no-ball' } },
    { weight: 1, delivery: { batterRuns: 0, extras: 1, extraType: 'leg-bye' } },
];

export function pickRandomDelivery() {
    const total = OUTCOME_WEIGHTS.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    for (const item of OUTCOME_WEIGHTS) {
        r -= item.weight;
        if (r <= 0) {
            return { ...item.delivery };
        }
    }
    return { batterRuns: 1, extraType: 'none' };
}

async function acquireLock() {
    if (!isRedisReady()) {
        return true;
    }
    try {
        const redis = getRedisClient();
        const result = await redis.set(LOCK_KEY, INSTANCE_ID, {
            NX: true,
            PX: Math.max(5000, env.demoDeliveryIntervalMs * 2),
        });
        if (result === 'OK') return true;
        const holder = await redis.get(LOCK_KEY);
        if (holder === INSTANCE_ID) {
            await redis.pExpire(LOCK_KEY, Math.max(5000, env.demoDeliveryIntervalMs * 2));
            return true;
        }
        return false;
    } catch {
        return true;
    }
}

export async function stepSimulator(matchId = env.demoMatchId, overrideDelivery = null) {
    const match = await Match.findOne({ matchId }).lean();
    if (!match) return null;

    if (match.status === 'completed') {
        if (match.isDemoMatch) {
            await resetDemoMatchCycle(matchId);
            cycleResetPending = false;
        }
        return null;
    }

    const delivery = overrideDelivery || pickRandomDelivery();
    const outcome = await recordDelivery(matchId, delivery);
    ticks += 1;
    lastBallAt = new Date().toISOString();
    lastError = null;
    return outcome;
}

async function tick() {
    if (paused || running) return;
    running = true;
    try {
        const hasLock = await acquireLock();
        if (!hasLock) return;

        const match = await Match.findOne({ matchId: env.demoMatchId }).lean();
        if (!match) return;

        if (match.status === 'completed') {
            if (!cycleResetPending) {
                cycleResetPending = true;
                setTimeout(() => {
                    resetDemoMatchCycle(env.demoMatchId)
                        .catch((err) => logger.warn('Demo cycle reset failed.', { message: err.message }))
                        .finally(() => {
                            cycleResetPending = false;
                        });
                }, 9000);
            }
            return;
        }

        await stepSimulator(env.demoMatchId);
    } catch (error) {
        lastError = error.message;
        logger.warn('Simulator tick failed.', { message: error.message });
    } finally {
        running = false;
    }
}

export function startSimulator() {
    if (!env.demoMode) {
        logger.info('Demo simulator disabled (DEMO_MODE=false).');
        return;
    }
    if (timer) return;

    timer = setInterval(tick, env.demoDeliveryIntervalMs);
    logger.info('Automatic demo match simulator started.', {
        matchId: env.demoMatchId,
        intervalMs: env.demoDeliveryIntervalMs,
        instanceId: INSTANCE_ID,
    });
}

export function stopSimulator() {
    if (timer) {
        clearInterval(timer);
        timer = null;
    }
}

export function pauseSimulator() {
    paused = true;
    return getSimulatorStatus();
}

export function resumeSimulator() {
    paused = false;
    return getSimulatorStatus();
}

export function getSimulatorStatus() {
    return {
        enabled: env.demoMode,
        active: Boolean(timer),
        paused,
        matchId: env.demoMatchId,
        intervalMs: env.demoDeliveryIntervalMs,
        instanceId: INSTANCE_ID,
        ticks,
        lastBallAt,
        lastError,
    };
}
