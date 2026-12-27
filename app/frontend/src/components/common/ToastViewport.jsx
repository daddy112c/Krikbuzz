import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Flame, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/cn';

const STYLE = {
    info: { icon: Info, border: 'border-white/15', text: 'text-content' },
    success: { icon: CheckCircle2, border: 'border-primary/40', text: 'text-primary' },
    warning: { icon: AlertTriangle, border: 'border-warning/40', text: 'text-warning' },
    danger: { icon: AlertTriangle, border: 'border-danger/40', text: 'text-danger' },
    event: { icon: Flame, border: 'border-lime/50', text: 'text-lime' },
};

export default function ToastViewport() {
    const { toasts, dismiss } = useToast();

    return (
        <div
            className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
            aria-live="polite"
            aria-atomic="false"
        >
            <AnimatePresence>
                {toasts.map((toast) => {
                    const meta = STYLE[toast.variant] || STYLE.info;
                    const Icon = meta.icon;
                    return (
                        <motion.div
                            key={toast.id}
                            initial={{ opacity: 0, y: 18, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.96 }}
                            className={cn(
                                'pointer-events-auto flex items-start gap-3 rounded-2xl border bg-surface/95 p-3.5 shadow-panel backdrop-blur-xl',
                                meta.border,
                            )}
                        >
                            <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', meta.text)} aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                                {toast.title && (
                                    <p className="text-xs font-bold uppercase tracking-wider text-content">
                                        {toast.title}
                                    </p>
                                )}
                                <p className="mt-0.5 text-sm text-muted">{toast.message}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => dismiss(toast.id)}
                                className="rounded-lg p-1 text-muted hover:bg-white/10 hover:text-content"
                                aria-label="Dismiss notification"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </motion.div>
                    );
                })}
            </AnimatePresence>
        </div>
    );
}
