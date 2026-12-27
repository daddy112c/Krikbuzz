import { api } from './api';

export const aiService = {
    async askMatch(matchId, question) {
        const response = await api.post(`/matches/${matchId}/ask`, { question });
        return {
            answer: response.data.answer || response.data.data?.answer || '',
            provider: response.data.provider || response.data.data?.provider || 'deterministic-facts',
            grounded: response.data.grounded ?? true,
        };
    },
};
