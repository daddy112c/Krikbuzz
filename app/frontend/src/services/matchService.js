import { api } from './api';

export const matchService = {
    async list(params = {}) {
        const response = await api.get('/matches', { params });
        return response.data.data?.matches || response.data.matches || [];
    },
    async getDetail(matchId) {
        const response = await api.get(`/matches/${matchId}`);
        return response.data.data.match;
    },
    async getScoreboard(matchId) {
        const response = await api.get(`/matches/${matchId}/scoreboard`);
        return response.data.data.scoreboard;
    },
    async getBalls(matchId, since = 0) {
        const response = await api.get(`/matches/${matchId}/balls`, { params: { since } });
        return response.data.data?.balls || response.data.balls || [];
    },
    async getCommentary(matchId, params = {}) {
        const response = await api.get(`/matches/${matchId}/commentary`, { params });
        return response.data.data.commentary || [];
    },
    async getScorecard(matchId) {
        const response = await api.get(`/matches/${matchId}/scorecard`);
        return response.data.data.scorecard;
    },
    async getStatistics(matchId) {
        const response = await api.get(`/matches/${matchId}/statistics`);
        return response.data.data.statistics;
    },
    async simulate(matchId, payload = {}) {
        const response = await api.post(`/matches/${matchId}/simulate`, payload);
        return response.data.data;
    },
};
