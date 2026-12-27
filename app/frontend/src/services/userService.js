import { api } from './api';

export const userService = {
    async getProfile(signal) {
        const response = await api.get('/users/me', { signal });
        return response.data.data;
    },

    async updateProfile(updates) {
        const response = await api.patch('/users/me', updates);
        return response.data.data.user;
    },
};