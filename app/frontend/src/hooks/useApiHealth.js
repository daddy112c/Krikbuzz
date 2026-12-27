import { useCallback, useEffect, useState } from 'react';
import { api, getApiErrorMessage } from '../services/api';

export default function useApiHealth() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function loadHealth() {
            setLoading(true);
            setError('');

            try {
                const response = await api.get('/health', {
                    signal: controller.signal,
                });

                if (active) {
                    setData(response.data.data);
                }
            } catch (requestError) {
                if (active && requestError?.code !== 'ERR_CANCELED') {
                    setData(null);
                    setError(getApiErrorMessage(requestError, 'The backend is unavailable.'));
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadHealth();

        return () => {
            active = false;
            controller.abort();
        };
    }, [attempt]);

    const refetch = useCallback(() => setAttempt((value) => value + 1), []);

    return { data, loading, error, refetch };
}