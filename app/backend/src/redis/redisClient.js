import { EventEmitter } from 'node:events';
import { createClient } from 'redis';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let client;
let pubClient;
let subClient;
let redisAvailable = false;
const localBus = new EventEmitter();
localBus.setMaxListeners(200);

export async function connectRedis() {
    if (client?.isReady) {
        return client;
    }

    try {
        const nextClient = createClient({
            url: env.redisUrl,
            socket: {
                connectTimeout: 3000,
                reconnectStrategy: (retries) => {
                    if (retries >= 2) {
                        return false;
                    }
                    return Math.min(retries * 200, 1000);
                },
            },
        });

        nextClient.on('error', (error) => {
            if (redisAvailable) {
                logger.warn('Redis client error; falling back to local bus.', {
                    message: error.message,
                });
            }
            redisAvailable = false;
        });

        nextClient.on('ready', () => {
            redisAvailable = true;
            logger.info('Redis connected.');
        });

        await nextClient.connect();
        client = nextClient;
        pubClient = nextClient.duplicate();
        subClient = nextClient.duplicate();
        pubClient.on('error', () => {});
        subClient.on('error', () => {});
        await Promise.all([pubClient.connect(), subClient.connect()]);
        redisAvailable = true;
        return client;
    } catch (error) {
        redisAvailable = false;
        client = undefined;
        pubClient = undefined;
        subClient = undefined;
        logger.warn(
            'Redis unavailable; using in-process pub/sub and rate-limit fallback. Start Redis for multi-instance scaling.',
            { message: error.message },
        );
        return null;
    }
}

export function getRedisClient() {
    return client || null;
}

export function isRedisReady() {
    return Boolean(redisAvailable && client?.isReady);
}

export async function publishEvent(channel, payload) {
    const serialized = JSON.stringify(payload);
    if (isRedisReady() && pubClient?.isReady) {
        try {
            await pubClient.publish(channel, serialized);
            return 'redis';
        } catch (error) {
            logger.warn('Redis publish failed; delivering locally.', {
                message: error.message,
            });
        }
    }
    localBus.emit(channel, serialized);
    return 'local';
}

export async function subscribeEvent(channel, handler) {
    const onLocal = (serialized) => {
        try {
            handler(JSON.parse(serialized));
        } catch (error) {
            logger.warn('Local pub/sub handler failed.', { message: error.message });
        }
    };
    localBus.on(channel, onLocal);

    if (isRedisReady() && subClient?.isReady) {
        await subClient.subscribe(channel, (serialized) => {
            try {
                handler(JSON.parse(serialized));
            } catch (error) {
                logger.warn('Redis pub/sub handler failed.', { message: error.message });
            }
        });
    }

    return async () => {
        localBus.off(channel, onLocal);
        if (isRedisReady() && subClient?.isReady) {
            try {
                await subClient.unsubscribe(channel);
            } catch {
                // Ignore unsubscribe errors during shutdown.
            }
        }
    };
}

export async function disconnectRedis() {
    redisAvailable = false;
    const clients = [subClient, pubClient, client];
    subClient = undefined;
    pubClient = undefined;
    client = undefined;

    await Promise.allSettled(
        clients
            .filter((item) => item?.isOpen)
            .map((item) => item.quit()),
    );
}
