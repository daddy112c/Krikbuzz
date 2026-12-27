import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../../utils/cn';

function ballTone(ball) {
    if (ball.isWicket) return 'border-danger/60 bg-danger/20 text-danger shadow-[0_0_14px_rgba(255,93,101,0.3)]';
    if (ball.batterRuns === 6) return 'border-lime/60 bg-lime/20 text-lime shadow-[0_0_14px_rgba(184,243,74,0.28)]';
    if (ball.batterRuns === 4) return 'border-primary/60 bg-primary/20 text-primary';
    if (ball.extraType && ball.extraType !== 'none') return 'border-warning/50 bg-warning/15 text-warning';
    if (ball.totalRuns === 0) return 'border-white/10 bg-white/[0.04] text-muted';
    return 'border-white/20 bg-white/[0.08] text-content';
}

export default function OverStrip({ balls = [] }) {
    return (
        <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
                This Over
            </span>
            <div className="flex flex-wrap items-center gap-2">
                <AnimatePresence initial={false}>
                    {balls.length === 0 ? (
                        <span className="text-xs text-muted">Waiting for next delivery...</span>
                    ) : (
                        balls.map((ball) => (
                            <motion.span
                                key={ball.seq}
                                initial={{ scale: 0.4, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                title={`${ball.label} — ${ball.outcome}`}
                                className={cn(
                                    'grid h-9 min-w-[2.25rem] place-items-center rounded-full border px-2 stat-number font-display text-xs font-extrabold',
                                    ballTone(ball),
                                )}
                            >
                                {ball.outcome}
                            </motion.span>
                        ))
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
