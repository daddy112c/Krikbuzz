import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const dismiss = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const pushToast = useCallback(
        ({ title, message, variant = 'info', duration = 4000 }) => {
            const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            setToasts((prev) => [...prev.slice(-4), { id, title, message, variant }]);
            if (duration > 0) {
                setTimeout(() => dismiss(id), duration);
            }
            return id;
        },
        [dismiss],
    );

    const value = useMemo(() => ({ toasts, pushToast, dismiss }), [toasts, pushToast, dismiss]);
    return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error('useToast must be used within ToastProvider');
    return ctx;
}
