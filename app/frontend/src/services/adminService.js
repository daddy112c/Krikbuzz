import { api } from './api';

export const adminService = {
    async getDashboard() {
        const response = await api.get('/admin/dashboard');
        return response.data.data;
    },
    async getUsers() {
        const response = await api.get('/admin/users');
        return response.data.data.users || [];
    },
    async getMatches() {
        const response = await api.get('/admin/matches');
        return response.data.data.matches || [];
    },
    async createMatch(payload) {
        const response = await api.post('/admin/matches', payload);
        return response.data.data.match;
    },
    async updateMatch(matchId, payload) {
        const response = await api.patch(`/admin/matches/${matchId}`, payload);
        return response.data.data.match;
    },
    async simulate(matchId, payload = {}) {
        const response = await api.post(`/admin/matches/${matchId}/simulate`, payload);
        return response.data.data;
    },
    async moderateChat(messageId, action) {
        const response = await api.patch(`/admin/chat/${messageId}`, { action });
        return response.data.data.message;
    },
};
