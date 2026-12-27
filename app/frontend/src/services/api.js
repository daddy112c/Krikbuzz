import axios from 'axios';

let accessToken = null;

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    timeout: 15000,
    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
});

export function setApiAccessToken(token) {
    accessToken = token || null;
}

export function getApiErrorMessage(error, fallback = 'Something went wrong.') {
    if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') {
        return 'Request cancelled.';
    }

    const fieldErrors = error?.response?.data?.error?.details?.fields;
    if (Array.isArray(fieldErrors) && fieldErrors.length > 0 && typeof fieldErrors[0]?.message === 'string') {
        return fieldErrors[0].message;
    }

    return (
        error?.response?.data?.message ||
        error?.response?.data?.error?.message ||
        error?.message ||
        fallback
    );
}

export function getApiFieldErrors(error) {
    const fields = error?.response?.data?.error?.details?.fields;
    if (!Array.isArray(fields)) {
        return {};
    }

    return fields.reduce((acc, item) => {
        if (item?.field && item?.message) {
            acc[item.field] = item.message;
        }
        return acc;
    }, {});
}