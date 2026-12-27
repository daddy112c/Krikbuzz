import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
// import { api, setApiAccessToken } from '../services/api';
import { setApiAccessToken } from '../services/api';
import { authService } from '../services/authService';

const AuthContext = createContext(null);
const TOKEN_KEY = 'krikbuzz.accessToken';

function readStoredToken() {
    try {
        return window.sessionStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(readStoredToken);
    const [loading, setLoading] = useState(Boolean(readStoredToken()));

    const clearSession = useCallback(() => {
        setApiAccessToken(null);
        setToken(null);
        setUser(null);

        try {
            window.sessionStorage.removeItem(TOKEN_KEY);
        } catch {
            // In-memory logout still succeeds when browser storage is unavailable.
        }
    }, []);

    const storeSession = useCallback((nextToken, nextUser) => {
        setApiAccessToken(nextToken);
        setToken(nextToken);
        setUser(nextUser);

        try {
            window.sessionStorage.setItem(TOKEN_KEY, nextToken);
        } catch {
            // The in-memory authenticated session remains usable.
        }
    }, []);

    useEffect(() => {
        let active = true;

        async function restoreSession() {
            if (!token) {
                setLoading(false);
                return;
            }

            setApiAccessToken(token);

            try {
                const nextUser = await authService.me();

                if (active) {
                    setUser(nextUser);
                }
            } catch {
                if (active) {
                    clearSession();
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        restoreSession();

        return () => {
            active = false;
        };
    }, [clearSession, token]);

    const login = useCallback(
        async (credentials) => {
            const result = await authService.login(credentials);
            storeSession(result.token, result.user);
            return result.user;
        },
        [storeSession],
    );

    const register = useCallback(
        async (details) => {
            const result = await authService.register(details);
            storeSession(result.token, result.user);
            return result.user;
        },
        [storeSession],
    );

    const logout = useCallback(async () => {
        try {
            if (token) {
                await authService.logout();
            }
        } finally {
            clearSession();
        }
    }, [clearSession, token]);

    const refreshUser = useCallback(async () => {
        const nextUser = await authService.me();
        setUser(nextUser);
        return nextUser;
    }, []);

    const value = useMemo(
        () => ({
            user,
            token,
            loading,
            isAuthenticated: Boolean(user && token),
            isAdmin: user?.role === 'admin',
            login,
            register,
            logout,
            refreshUser,
            setUser,
            clearSession,
        }),
        [
            user,
            token,
            loading,
            login,
            register,
            logout,
            refreshUser,
            clearSession,
        ],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider.');
    }

    return context;
}