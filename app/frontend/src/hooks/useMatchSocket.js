import { useEffect, useRef, useState } from 'react';
import { connectSocket } from '../services/socket';

export function useSocketStatus() {
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        const socket = connectSocket();
        const onConnect = () => setConnected(true);
        const onDisconnect = () => setConnected(false);

        setConnected(socket.connected);
        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);

        return () => {
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
        };
    }, []);

    return connected;
}

/**
 * Subscribes to a match room with lossless seq tracking & automatic replay on reconnect.
 */
export function useMatchSocket(matchId, handlers = {}) {
    const [connectionState, setConnectionState] = useState('connecting');
    const [lastSeq, setLastSeq] = useState(0);
    const [replayedCount, setReplayedCount] = useState(0);
    const lastSeqRef = useRef(0);
    const seenSeqsRef = useRef(new Set());
    const handlersRef = useRef(handlers);
    handlersRef.current = handlers;

    useEffect(() => {
        if (!matchId) return undefined;
        seenSeqsRef.current.clear();
        lastSeqRef.current = 0;
        setLastSeq(0);

        const socket = connectSocket();

        const joinRoom = (seqForReplay) => {
            setConnectionState(seqForReplay > 0 ? 'syncing' : 'connecting');
            socket.emit('match:join', {
                matchId,
                lastSeq: seqForReplay > 0 ? seqForReplay : 0,
            });
        };

        const onConnect = () => joinRoom(lastSeqRef.current);
        const onDisconnect = () => setConnectionState('reconnecting');
        const onSynced = (payload) => {
            if (payload?.matchId !== matchId) return;
            setConnectionState('live');
            if (payload.replayedCount > 0) {
                setReplayedCount((c) => c + payload.replayedCount);
            }
            if (typeof payload.lastSeq === 'number' && payload.lastSeq > lastSeqRef.current) {
                lastSeqRef.current = payload.lastSeq;
                setLastSeq(payload.lastSeq);
            }
        };

        const onBall = (ball) => {
            if (ball?.matchId !== matchId) return;
            if (seenSeqsRef.current.has(ball.seq)) return;
            seenSeqsRef.current.add(ball.seq);
            if (ball.seq > lastSeqRef.current) {
                lastSeqRef.current = ball.seq;
                setLastSeq(ball.seq);
            }
            handlersRef.current.onBall?.(ball);
        };

        const onScoreboard = (sb) => {
            if (sb?.matchId !== matchId) return;
            handlersRef.current.onScoreboard?.(sb);
        };

        const onCommentary = (entry) => {
            if (entry?.matchId !== matchId) return;
            handlersRef.current.onCommentary?.(entry);
        };

        const onChat = (msg) => {
            if (msg?.matchId !== matchId) return;
            handlersRef.current.onChat?.(msg);
        };

        const onPredictionScored = (payload) => {
            if (payload?.matchId !== matchId) return;
            handlersRef.current.onPredictionScored?.(payload);
        };

        const onLeaderboardUpdated = (payload) => {
            if (payload?.matchId !== matchId) return;
            handlersRef.current.onLeaderboardUpdated?.(payload);
        };

        const onInningsSummary = (payload) => {
            if (payload?.matchId !== matchId) return;
            handlersRef.current.onInningsSummary?.(payload);
        };

        const onMatchReset = (payload) => {
            if (payload?.matchId !== matchId) return;
            handlersRef.current.onMatchReset?.(payload);
        };

        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        socket.on('match:synced', onSynced);
        socket.on('ball:new', onBall);
        socket.on('scoreboard:update', onScoreboard);
        socket.on('commentary:new', onCommentary);
        socket.on('chat:new', onChat);
        socket.on('prediction:scored', onPredictionScored);
        socket.on('leaderboard:updated', onLeaderboardUpdated);
        socket.on('summary:innings', onInningsSummary);
        socket.on('match:reset', onMatchReset);

        if (socket.connected) {
            joinRoom(0);
        }

        return () => {
            socket.emit('match:leave', { matchId });
            socket.off('connect', onConnect);
            socket.off('disconnect', onDisconnect);
            socket.off('match:synced', onSynced);
            socket.off('ball:new', onBall);
            socket.off('scoreboard:update', onScoreboard);
            socket.off('commentary:new', onCommentary);
            socket.off('chat:new', onChat);
            socket.off('prediction:scored', onPredictionScored);
            socket.off('leaderboard:updated', onLeaderboardUpdated);
            socket.off('summary:innings', onInningsSummary);
            socket.off('match:reset', onMatchReset);
        };
    }, [matchId]);

    return { connectionState, lastSeq, replayedCount };
}
