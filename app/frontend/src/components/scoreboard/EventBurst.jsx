import { AnimatePresence, motion } from 'framer-motion';

export default function EventBurst({ event }) {
    const style =
        event?.kind === 'WICKET'
            ? 'from-danger/90 to-red-900/90 border-danger text-white shadow-[0_0_60px_rgba(255,93,101,0.5)]'
            : event?.kind === 'SIX'
                ? 'from-lime/95 to-primary/90 border-lime text-canvas shadow-[0_0_60px_rgba(184,243,74,0.45)]'
                : 'from-primary/95 to-emerald-700/90 border-primary text-canvas shadow-[0_0_50px_rgba(22,199,132,0.4)]';

    return (
        <AnimatePresence>
            {event && (
                <motion.div
                    key={event.id}
                    initial={{ opacity: 0, scale: 0.75, y: -20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -12 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    className={`pointer-events-none fixed left-1/2 top-24 z-[70] -translate-x-1/2 rounded-full border bg-gradient-to-r px-8 py-3 text-center ${style}`}
                    role="status"
                    aria-live="assertive"
                >
                    <p className="font-display text-2xl font-extrabold tracking-[0.18em]">
                        {event.kind}!
                    </p>
                    {event.subtitle && (
                        <p className="text-xs font-semibold opacity-90">{event.subtitle}</p>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    );
}
