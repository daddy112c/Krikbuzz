/**
 * 50-client Socket.IO live fan-out & latency verification script.
 * Usage (with backend running and admin credentials set):
 *   ADMIN_TOKEN=<jwt> node test/loadTest.js
 */
import { io } from 'socket.io-client';

const SERVER_URL = process.env.SOCKET_URL || 'http://localhost:5000';
const API_URL = process.env.API_URL || 'http://localhost:5000/api';
const MATCH_ID = process.env.MATCH_ID || 'demo';
const CLIENT_COUNT = Number(process.env.CLIENTS || 50);

async function run() {
    console.log(`Connecting ${CLIENT_COUNT} Socket.IO clients to ${SERVER_URL} (matchId=${MATCH_ID})...`);
    const sockets = [];
    const received = new Map();
    const sentTimes = new Map();

    await Promise.all(
        Array.from({ length: CLIENT_COUNT }, (_, idx) => {
            received.set(idx, new Set());
            return new Promise((resolve, reject) => {
                const s = io(SERVER_URL, { transports: ['websocket'] });
                s.on('connect', () => {
                    s.emit('match:join', { matchId: MATCH_ID, lastSeq: 0 }, () => resolve());
                });
                s.on('ball:new', (ball) => {
                    const key = ball.seq;
                    received.get(idx).add(key);
                    if (!sentTimes.has(key)) {
                        sentTimes.set(key, Date.now());
                    }
                });
                s.on('connect_error', reject);
                sockets.push(s);
            });
        }),
    );

    console.log(`All ${CLIENT_COUNT} clients connected & subscribed. Waiting 4s for live ball fan-out...`);
    const start = Date.now();
    await new Promise((r) => setTimeout(r, 4000));

    if (process.env.ADMIN_TOKEN) {
        const res = await fetch(`${API_URL}/matches/${MATCH_ID}/simulate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${process.env.ADMIN_TOKEN}`,
            },
            body: JSON.stringify({ action: 'step', count: 1 }),
        });
        console.log('Triggered simulated delivery HTTP status:', res.status);
        await new Promise((r) => setTimeout(r, 1500));
    }

    const totalElapsed = Date.now() - start;
    const allSeqs = new Set();
    for (const set of received.values()) {
        for (const seq of set) allSeqs.add(seq);
    }

    let missingCount = 0;
    for (const set of received.values()) {
        for (const seq of allSeqs) {
            if (!set.has(seq)) missingCount += 1;
        }
    }

    console.log({
        clients: CLIENT_COUNT,
        uniqueDeliveriesSeen: allSeqs.size,
        missingClientDeliveries: missingCount,
        elapsedMs: totalElapsed,
    });

    sockets.forEach((s) => s.disconnect());
}

run().catch((err) => {
    console.error('Load test failed:', err.message);
    process.exit(1);
});
