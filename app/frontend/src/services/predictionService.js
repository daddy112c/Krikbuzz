import { api } from './api';

export const predictionService = {
    async submit(matchId, payload) {
        const response = await api.post(`/matches/${matchId}/predictions`, payload);
        return response.data.data.prediction;
    },
    async getMine(matchId) {
        const response = await api.get(`/matches/${matchId}/predictions/me`);
        return response.data.data.predictions || [];
    },
    async getAll(matchId) {
        const response = await api.get(`/matches/${matchId}/predictions`);
        return response.data.data;
    },
};
