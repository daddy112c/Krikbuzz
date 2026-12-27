import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';
import { env } from './config/env.js';
import { isDatabaseReady } from './database/connectDatabase.js';
import { getRedisClient, isRedisReady } from './redis/redisClient.js';
import {
    errorHandler,
    notFoundHandler,
} from './middleware/errorMiddleware.js';
import apiRoutes from './routes/index.js';
import './models/index.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet());
app.use(
    cors({
        origin: env.webUrl.split(',').map((origin) => origin.trim()),
        credentials: true,
        methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }),
);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(mongoSanitize());

if (!env.isTest) {
    app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

app.get('/api/health', async (req, res) => {
    const mongodbReady = isDatabaseReady();
    let redisReady = isRedisReady();

    if (redisReady) {
        try {
            redisReady = (await getRedisClient().ping()) === 'PONG';
        } catch {
            redisReady = false;
        }
    }

    const healthy = mongodbReady;

    res.status(healthy ? 200 : 503).json({
        success: healthy,
        status: healthy ? 'ok' : 'degraded',
        message: healthy
            ? 'Krikbuzz backend is healthy.'
            : 'Database is unavailable.',
        data: {
            status: healthy ? 'ok' : 'degraded',
            service: 'krikbuzz-backend',
            environment: env.nodeEnv,
            timestamp: new Date().toISOString(),
            services: {
                mongodb: mongodbReady ? 'connected' : 'unavailable',
                redis: redisReady ? 'connected' : 'fallback',
            },
        },
    });
});

app.use('/api', apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;