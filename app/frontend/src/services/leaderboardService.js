import { api } from './api';

export const leaderboardService = {
    async getGlobal(period = 'global', limit = 50) {
        const response = await api.get('/leaderboard', { params: { period, limit } });
        return response.data.data.leaderboard || [];
    },
    async getMatch(matchId) {
        const response = await api.get(`/matches/${matchId}/leaderboard`);
        return response.data.data?.leaderboard || response.data.leaderboard || [];
    },
};
