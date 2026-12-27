import { env } from './env.js';

function write(level, message, metadata) {
    const entry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        ...(metadata ? { metadata } : {}),
    };

    const output = env.isProduction ? JSON.stringify(entry) : entry;
    const method = level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log';

    console[method](output);
}

export const logger = {
    info: (message, metadata) => write('info', message, metadata),
    warn: (message, metadata) => write('warn', message, metadata),
    error: (message, metadata) => write('error', message, metadata),
};