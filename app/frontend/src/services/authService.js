import { api } from './api';

export const authService = {
    async login(credentials) {
        const response = await api.post('/auth/login', credentials);
        return response.data.data;
    },

    async register(details) {
        const response = await api.post('/auth/signup', details);
        return response.data.data;
    },

    async me() {
        const response = await api.get('/auth/me');
        return response.data.data.user;
    },

    async logout() {
        const response = await api.post('/auth/logout');
        return response.data.data;
    },

    async forgotPassword(email) {
        const response = await api.post('/auth/forgot-password', { email });
        return response.data;
    },

    async resetPassword(token, password) {
        const response = await api.post('/auth/reset-password', {
            token,
            password,
        });
        return response.data;
    },
};