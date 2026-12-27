import { io } from 'socket.io-client';

let socket;

export function getSocket() {
    if (!socket) {
        socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
            autoConnect: false,
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 500,
            reconnectionDelayMax: 5000,
            timeout: 10000,
        });
    }

    return socket;
}

export function connectSocket() {
    const instance = getSocket();

    if (!instance.connected) {
        instance.connect();
    }

    return instance;
}

export function disconnectSocket() {
    if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
    }
}