import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import {
    connectDatabase,
    disconnectDatabase,
} from './database/connectDatabase.js';
import {
    connectRedis,
    disconnectRedis,
} from './redis/redisClient.js';
import { closeSocketServer, createSocketServer } from './websocket/io.js';
import { seedDemoDatabase } from './modules/simulator/seedData.js';
import { startSimulator, stopSimulator } from './modules/simulator/simulator.service.js';

let httpServer;
let shuttingDown = false;

export async function startServer() {
    await connectDatabase();
    await connectRedis();

    httpServer = http.createServer(app);
    await createSocketServer(httpServer);

    if (env.demoMode && !env.isTest) {
        await seedDemoDatabase().catch((error) => {
            logger.warn('Demo seed skipped or partially completed.', { message: error.message });
        });
        startSimulator();
    }

    await new Promise((resolve, reject) => {
        httpServer.once('error', reject);
        httpServer.listen(env.port, '0.0.0.0', resolve);
    });

    logger.info(`Krikbuzz backend listening on port ${env.port}.`, {
        environment: env.nodeEnv,
        demoMode: env.demoMode,
    });

    return httpServer;
}

export async function shutdown(signal = 'shutdown') {
    if (shuttingDown) {
        return;
    }

    shuttingDown = true;
    logger.info(`Graceful shutdown started: ${signal}.`);
    stopSimulator();
    await closeSocketServer().catch(() => {});

    if (httpServer?.listening) {
        await new Promise((resolve, reject) => {
            httpServer.close((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
    }

    await Promise.allSettled([disconnectRedis(), disconnectDatabase()]);
    logger.info('Graceful shutdown completed.');
}

const isEntryPoint =
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntryPoint) {
    startServer().catch((error) => {
        logger.error('Backend startup failed.', {
            message: error.message,
            stack: error.stack,
        });
        process.exitCode = 1;
    });

    for (const signal of ['SIGINT', 'SIGTERM']) {
        process.on(signal, () => {
            shutdown(signal)
                .then(() => {
                    process.exitCode = 0;
                })
                .catch((error) => {
                    logger.error('Graceful shutdown failed.', { message: error.message });
                    process.exitCode = 1;
                });
        });
    }
}