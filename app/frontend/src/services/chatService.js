import { api } from './api';

export const chatService = {
    async getHistory(matchId, limit = 60) {
        const response = await api.get(`/matches/${matchId}/chat`, { params: { limit } });
        return response.data.data.messages || [];
    },
    async sendMessage(matchId, text) {
        const response = await api.post(`/matches/${matchId}/chat`, { text });
        return response.data.data.message;
    },
    async reportMessage(matchId, messageId, reason) {
        const response = await api.post(`/matches/${matchId}/chat/${messageId}/report`, { reason });
        return response.data.data.report;
    },
    async blockUser(matchId, userId) {
        const response = await api.post(`/matches/${matchId}/chat/block`, { userId });
        return response.data.data;
    },
};
